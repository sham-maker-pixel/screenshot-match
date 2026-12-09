import { z } from 'zod';
import { extrasSchema, feedbackSchema, personaSchema } from './study-schema';
export const historyEntrySchema = z.object({
  id: z.string(), topic: z.string(), persona: personaSchema, createdAt: z.number(), explanation: z.string(),
  extras: extrasSchema.nullable(), response: z.string(), feedback: feedbackSchema.nullable(),
});
export type HistoryEntry = z.infer<typeof historyEntrySchema>;
const KEY = 'feyntalk-history';
export function loadHistory(): HistoryEntry[] {
  try { const parsed = z.array(historyEntrySchema).safeParse(JSON.parse(localStorage.getItem(KEY) ?? '[]')); return parsed.success ? parsed.data : []; } catch { return []; }
}
export function upsertHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory().filter((item) => item.id !== entry.id)].slice(0, 30);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full */ }
  return next;
}
export function removeHistory(id: string): HistoryEntry[] {
  const next = loadHistory().filter((item) => item.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
