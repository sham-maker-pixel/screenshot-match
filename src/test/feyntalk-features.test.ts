import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '@/lib/study-history';
import { recommendTopics } from '@/lib/study-recommendations';
import { conceptDiagramType } from '@/components/study/concept-diagram';

const entry = (topic: string): HistoryEntry => ({ id: topic, topic, persona: 'friendly', language: 'english', createdAt: 1, explanation: '', extras: null, response: '', feedback: null });

describe('FeynTalk feature helpers', () => {
  it('recommends thermodynamics next steps', () => {
    expect(recommendTopics([entry('Entropy and T-S diagrams')])).toEqual(['Carnot Engine', 'Laws of Thermodynamics', 'Specific Heat Capacity']);
  });
  it('falls back to domain-specific practice topics', () => {
    expect(recommendTopics([entry('Database Indexing')])[2]).toContain('Database Indexing');
  });
  it('detects exact scientific diagram types', () => {
    expect(conceptDiagramType('Entropy T-S graph')).toBe('ts');
    expect(conceptDiagramType('P-V diagram')).toBe('pv');
    expect(conceptDiagramType('Calorimetry setup')).toBe('calorimetry');
  });
});
