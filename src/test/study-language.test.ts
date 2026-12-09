import { describe, expect, it } from 'vitest';
import { analysisInputSchema, topicSchema } from '@/lib/study-schema';
import { historyEntrySchema } from '@/lib/study-history';
import { recognitionLanguage, narrationVoice } from '@/lib/study-language';

describe('Study languages', () => {
  it('accepts English, Tanglish, and Hinglish and rejects other choices', () => {
    for (const language of ['english', 'tanglish', 'hinglish']) {
      const input = { topic: 'Photosynthesis', persona: 'friendly', language };
      expect(topicSchema.parse(input).language).toBe(language);
      expect(analysisInputSchema.parse({ ...input, explanation: 'Plants make food.', response: 'Sunlight helps.' }).language).toBe(language);
    }
    expect(topicSchema.safeParse({ topic: 'Plants', persona: 'friendly', language: 'french' }).success).toBe(false);
  });
  it('keeps older history entries in English and saves mixed-language choices', () => {
    const entry = { id: 'one', topic: 'Plants', persona: 'friendly', createdAt: 1, explanation: 'Food', extras: null, response: '', feedback: null };
    expect(historyEntrySchema.parse(entry).language).toBe('english');
    for (const language of ['tanglish', 'hinglish']) expect(historyEntrySchema.parse({ ...entry, language }).language).toBe(language);
  });
  it('uses Tamil recognition for Tanglish teach-back', () => {
    expect(recognitionLanguage('tanglish')).toBe('ta-IN');
  });
  it('uses Hindi recognition for Hinglish teach-back', () => {
    expect(recognitionLanguage('hinglish')).toBe('hi-IN');
  });
  it('prefers an Indian English female voice for Romanized mixed-language narration', () => {
    const voices = [{ name: 'Samantha', lang: 'en-US' }, { name: 'Google English India Female', lang: 'en-IN' }];
    for (const language of ['tanglish', 'hinglish'] as const) expect(narrationVoice(voices, language)?.lang).toBe('en-IN');
    expect(narrationVoice(voices, 'english')?.name).toBe('Samantha');
    expect(narrationVoice([], 'tanglish')).toBeUndefined();
  });
});