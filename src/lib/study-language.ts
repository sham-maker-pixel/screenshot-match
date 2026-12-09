import { z } from 'zod';

export const languageSchema = z.enum(['english', 'tanglish', 'hinglish']);
export type StudyLanguage = z.infer<typeof languageSchema>;
export const studyLanguages = [
  { id: 'english', label: 'English' },
  { id: 'tanglish', label: 'Tanglish (Tamil + English)' },
  { id: 'hinglish', label: 'Hinglish (Hindi + English)' },
] as const;

export function languageInstructions(language: StudyLanguage): string {
  switch (language) {
    case 'tanglish': return 'Write all learner-facing content in natural Tanglish: conversational Tamil mixed with English, using Latin letters only (Romanized Tamil), never Tamil script. Use Tamil sentence structure and everyday Tamil words, retaining English technical terms and explaining them simply. Do not write English-only content. Apply this to explanations, diagram titles/labels/details, questions/options/why, feedback, summaries, and flashcards. Keep JSON property names unchanged.';
    case 'hinglish': return 'Write all learner-facing content in natural Hinglish: conversational Hindi mixed with English, using Latin letters only (Romanized Hindi), never Devanagari script. Use Hindi sentence structure and everyday Hindi words, retaining English technical terms and explaining them simply. Do not write English-only content. Apply this to explanations, diagram titles/labels/details, questions/options/why, feedback, summaries, and flashcards. Keep JSON property names unchanged.';
    case 'english': return 'Write all learner-facing content in English. Keep JSON property names unchanged.';
  }
}

export function recognitionLanguage(language: StudyLanguage): string {
  return language === 'tanglish' ? 'ta-IN' : language === 'hinglish' ? 'hi-IN' : 'en-US';
}

export function narrationLanguage(language: StudyLanguage): string {
  return language === 'tanglish' ? 'ta-IN' : language === 'hinglish' ? 'hi-IN' : 'en-US';
}

const femaleNames = ['samantha', 'victoria', 'zira', 'karen', 'female', 'aria', 'jenny', 'susan', 'moira', 'tessa', 'fiona', 'serena', 'allison', 'ava', 'google us english'];
export function narrationVoice<T extends { name: string; lang: string }>(voices: T[], language: StudyLanguage): T | undefined {
  // Prefer a native Tamil/Hindi voice so mixed-language narration sounds like the real language.
  const native = voices.filter((voice) => voice.lang.toLowerCase() === narrationLanguage(language));
  if (language !== 'english' && native.length) {
    for (const name of nativeFemaleNames) {
      const match = native.find((voice) => voice.name.toLowerCase().includes(name));
      if (match) return match;
    }
    return native[0];
  }
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'));
  const indian = english.filter((voice) => voice.lang.toLowerCase() === 'en-in');
  const candidates = language !== 'english' && indian.length ? indian : english;
  for (const name of femaleNames) {
    const match = candidates.find((voice) => voice.name.toLowerCase().includes(name));
    if (match) return match;
  }
  return candidates.find((voice) => voice.lang === 'en-US') ?? candidates[0];
}
const nativeFemaleNames = ['female', 'lakshmi', 'priya', 'swara', 'kalpana', 'geeta', 'ilha', 'vaani', 'meera', 'sithara', 'saranya', 'yaazhini', 'inni'];