import { describe, expect, it } from 'vitest';
import { analysisInputSchema, topicSchema } from '@/lib/study-schema';
import { historyEntrySchema } from '@/lib/study-history';
import { recognitionLanguage, narrationVoice, narrationLanguage } from '@/lib/study-language';
import { tamilNarrationText } from '@/lib/tamil-narration';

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
  it('prefers a native Tamil voice for Tanglish narration and an Indian English fallback', () => {
    const voices = [{ name: 'Samantha', lang: 'en-US' }, { name: 'Google Tamil Female', lang: 'ta-IN' }, { name: 'Google English India Female', lang: 'en-IN' }];
    expect(narrationVoice(voices, 'tanglish')?.lang).toBe('ta-IN');
    expect(narrationVoice([{ name: 'Samantha', lang: 'en-US' }, { name: 'Google English India Female', lang: 'en-IN' }], 'tanglish')?.lang).toBe('en-IN');
    expect(narrationVoice(voices, 'english')?.name).toBe('Samantha');
    expect(narrationVoice([], 'tanglish')).toBeUndefined();
  });
  it('uses Hindi narration language for Hinglish', () => {
    expect(narrationLanguage('hinglish')).toBe('hi-IN');
  });
  it('converts Romanized Tamil to Tamil script for narration while keeping English words', () => {
    const converted = tamilNarrationText('Vanakkam! Indha topic romba mukkiyam. So the process is simple.');
    expect(converted).toContain('வணக்கம்');
    expect(converted).toContain('முக்கியம்');
    expect(converted).toContain('So');
    expect(converted).toContain('the');
    expect(tamilNarrationText('Plain English stays as it is.')).toBe('Plain English stays as it is.');
  });
});