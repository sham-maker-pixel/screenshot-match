import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { studyResponse } from '@/lib/study-ai.server';

const topic = { topic: 'Photosynthesis', persona: 'friendly', language: 'english' };
const feedback = {
  strengths: ['Correct definition'],
  missed_points: [],
  weaknesses: [],
  summary: ['Sunlight', 'Water', 'Sugar'],
  flashcards: Array.from({ length: 4 }, (_, index) => ({ question: `Question ${index}`, answer: `Answer ${index}` })),
};

function sse(events: unknown[]): Response {
  const body = events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

function textEvent(text: string) {
  return { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] };
}

async function events(response: Response): Promise<Array<Record<string, unknown>>> {
  const body = await response.text();
  return body.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line) as Record<string, unknown>);
}

describe('Gemini study connection', () => {
  beforeEach(() => {
    process.env['LOVABLE_API_KEY'] = 'test-lovable-key';
    process.env['UDC_GOOGLE_GEMINI_API_KEY'] = 'test-connection-key';
  });

  afterEach(() => vi.unstubAllGlobals());

  it('streams explanation text through the existing study interface', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sse([textEvent('Plants '), textEvent('make food.')]));
    vi.stubGlobal('fetch', fetchMock);
    const response = await studyResponse(new Request('http://localhost/api/explain', { method: 'POST', body: JSON.stringify(topic) }), 'explain');
    expect(await events(response)).toEqual([{ delta: 'Plants ' }, { delta: 'make food.' }, { complete: 'Plants make food.' }]);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('gemini-3.5-flash:streamGenerateContent');
    expect(JSON.parse(String(init.body))).toMatchObject({ systemInstruction: { parts: [{ text: expect.stringContaining('Feynman Technique') }] } });
  });

  it('validates structured Gemini feedback before returning it', async () => {
    const encoded = JSON.stringify(feedback);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(sse([textEvent(encoded.slice(0, 30)), textEvent(encoded.slice(30))])));
    const response = await studyResponse(new Request('http://localhost/api/analyze', { method: 'POST', body: JSON.stringify({ ...topic, explanation: 'Plants make food.', response: 'Plants use sunlight.' }) }), 'analyze');
    expect(await events(response)).toEqual([{ complete: feedback }]);
  });

  it('surfaces Gemini quota failures instead of mentioning Lovable AI credits', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: 'Quota exceeded' } }), { status: 429 })));
    const response = await studyResponse(new Request('http://localhost/api/explain', { method: 'POST', body: JSON.stringify(topic) }), 'explain');
    const [event] = await events(response);
    expect(String(event?.['error'])).toContain('429');
    expect(String(event?.['error'])).toContain('Quota exceeded');
    expect(String(event?.['error'])).not.toContain('Lovable');
  });

  it('sends uploaded study images as Gemini inline image data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sse([textEvent('Notes about osmosis')]));
    vi.stubGlobal('fetch', fetchMock);
    const image = `data:image/png;base64,${Buffer.from('study-image').toString('base64')}`;
    const response = await studyResponse(new Request('http://localhost/api/read-notes', { method: 'POST', body: JSON.stringify({ image }) }), 'read');
    expect(await events(response)).toEqual([{ complete: 'Notes about osmosis' }]);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const request = JSON.parse(String(init.body));
    expect(request.contents[0].parts[0].inlineData).toEqual({ mimeType: 'image/png', data: image.split(',')[1] });
  });
});
