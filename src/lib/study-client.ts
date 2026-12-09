import { z } from 'zod';
const eventSchema = z.object({ delta: z.string().optional(), complete: z.unknown().optional(), error: z.string().optional() });
export async function requestStudy(path: '/api/explain' | '/api/analyze' | '/api/extras' | '/api/read-notes', data: unknown, onDelta?: (delta: string) => void): Promise<unknown> {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!response.ok || !response.body) throw new Error('We couldn’t connect. Your work is safe—please try again.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result: unknown;
  const consume = (line: string) => {
    if (!line.trim()) return;
    const event = eventSchema.parse(JSON.parse(line));
    if (event.error) throw new Error(event.error);
    if (event.delta) onDelta?.(event.delta);
    if (event.complete !== undefined) result = event.complete;
  };
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      lines.forEach(consume);
    }
    buffer += decoder.decode();
    consume(buffer);
    if (result === undefined) throw new Error('The response was interrupted. Please try again.');
    return result;
  } finally { reader.releaseLock(); }
}
