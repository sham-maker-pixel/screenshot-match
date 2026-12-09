import { describe, expect, it } from 'vitest';
import { feedbackSchema, parseFeedback, topicSchema, analysisInputSchema } from '@/lib/study-schema';
const feedback = { strengths: ['Correct definition'], missed_points: ['Energy conversion'], weaknesses: [], summary: ['Sunlight', 'Water', 'Sugar'], flashcards: Array.from({ length: 4 }, (_, i) => ({ question: `Question ${i}`, answer: `Answer ${i}` })) };
describe('Study rules', () => {
  it('requires exactly four flashcards', () => {
    expect(feedbackSchema.safeParse(feedback).success).toBe(true);
    expect(feedbackSchema.safeParse({ ...feedback, flashcards: feedback.flashcards.slice(0, 3) }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...feedback, flashcards: [...feedback.flashcards, { question: 'Extra', answer: 'Extra' }] }).success).toBe(false);
  });
  it('requires exactly three summary bullets', () => {
    expect(feedbackSchema.safeParse({ ...feedback, summary: ['One', 'Two'] }).success).toBe(false);
    expect(feedbackSchema.safeParse(feedback).success).toBe(true);
  });
  it('accepts the two requested personas only', () => {
    for (const persona of ['friendly', 'examiner']) expect(topicSchema.safeParse({ topic: 'Photosynthesis', persona }).success).toBe(true);
    expect(topicSchema.safeParse({ topic: 'Photosynthesis', persona: 'other' }).success).toBe(false);
  });
  it('requires a nonempty student teach-back', () => {
    expect(analysisInputSchema.safeParse({ topic: 'Photosynthesis', persona: 'friendly', explanation: 'Plants make food.', response: '  ' }).success).toBe(false);
  });
  it('safely handles malformed structured feedback', () => {
    expect(parseFeedback('not json')).toBeNull();
    expect(parseFeedback('{}')).toBeNull();
    expect(parseFeedback('```json\n' + JSON.stringify(feedback) + '\n```')).toEqual(feedback);
  });
});
import { extrasSchema } from '@/lib/study-schema';
describe('Check-in questions', () => {
  const base = { diagram: { title: 'T', steps: [1, 2, 3].map((i) => ({ label: `L${i}`, detail: 'D' })) }, checks: [0, 1].map(() => ({ question: 'Q', options: ['a', 'b', 'c'], answer: 1, why: 'W' })) };
  it('requires exactly two questions with a valid answer', () => {
    expect(extrasSchema.safeParse(base).success).toBe(true);
    expect(extrasSchema.safeParse({ ...base, checks: base.checks.slice(0, 1) }).success).toBe(false);
    expect(extrasSchema.safeParse({ ...base, checks: base.checks.map((c) => ({ ...c, answer: 3 })) }).success).toBe(false);
  });
});
