import { z } from 'zod';
import { languageSchema } from './study-language';
export const personaSchema = z.enum(['friendly', 'examiner']);
export type Persona = z.infer<typeof personaSchema>;
export const topicSchema = z.object({ topic: z.string().trim().min(1).max(6000), persona: personaSchema, language: languageSchema.default('english') });
export const analysisInputSchema = topicSchema.extend({ explanation: z.string().min(1).max(16000), response: z.string().trim().min(1).max(10000) });
export const feedbackSchema = z.object({
  strengths: z.array(z.string()),
  missed_points: z.array(z.string()),
  weaknesses: z.array(z.object({ issue: z.string(), correction: z.string() })),
  summary: z.array(z.string()).length(3),
  flashcards: z.array(z.object({ question: z.string(), answer: z.string() })).length(4),
});
export type Feedback = z.infer<typeof feedbackSchema>;
export function parseFeedback(text: string): Feedback | null {
  try {
    const clean = text.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    const parsed = feedbackSchema.safeParse(JSON.parse(clean));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
export const extrasSchema = z.object({
  diagram: z.object({ title: z.string(), steps: z.array(z.object({ label: z.string(), detail: z.string() })).min(3).max(6) }),
  checks: z.array(z.object({ question: z.string(), options: z.array(z.string()).length(3), answer: z.number().int().min(0).max(2), why: z.string() })).length(2),
});
export type Extras = z.infer<typeof extrasSchema>;
export const readInputSchema = z.object({ image: z.string().max(8_000_000).regex(/^data:image\/(png|jpeg|webp|gif);base64,/) });
export function parseJson<T>(text: string, schema: z.ZodType<T>): T | null {
  try {
    const clean = text.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    const parsed = schema.safeParse(JSON.parse(clean));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
