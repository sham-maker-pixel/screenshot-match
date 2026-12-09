import type { HistoryEntry } from './study-history';

const TOPIC_MAP: Array<{ terms: string[]; recommendations: string[] }> = [
  { terms: ['thermodynamic', 'entropy', 'heat engine', 'carnot'], recommendations: ['Carnot Engine', 'Laws of Thermodynamics', 'Specific Heat Capacity'] },
  { terms: ['calorimetry', 'specific heat', 'heat transfer', 'latent heat'], recommendations: ['Heat Transfer', 'Latent Heat', 'Newton’s Law of Cooling'] },
  { terms: ['mechanics', 'force', 'motion', 'velocity', 'acceleration'], recommendations: ['Newton’s Laws of Motion', 'Work and Energy', 'Momentum'] },
  { terms: ['photosynthesis', 'plant', 'chlorophyll'], recommendations: ['Cellular Respiration', 'Plant Transpiration', 'Light and Plant Growth'] },
  { terms: ['electric', 'current', 'voltage', 'circuit', 'ohm'], recommendations: ['Kirchhoff’s Laws', 'Electrical Power', 'Capacitance'] },
  { terms: ['blockchain', 'bitcoin', 'crypto'], recommendations: ['Cryptography Basics', 'Consensus Algorithms', 'Smart Contracts'] },
];

export function recommendTopics(history: HistoryEntry[], currentTopic?: string): string[] {
  const topics = [currentTopic ?? '', ...history.map((entry) => entry.topic)].join(' ').toLowerCase();
  const matches = TOPIC_MAP.find((group) => group.terms.some((term) => topics.includes(term)));
  if (matches) return matches.recommendations;

  const domainWords = history
    .map((entry) => entry.topic.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (domainWords.length) {
    const base = domainWords[0].replace(/\s+(basics?|introduction|explained)$/i, '').trim();
    return [`Advanced ${base}`, `Applications of ${base}`, `Practice Problems: ${base}`].slice(0, 3);
  }
  return ['Newton’s Third Law', 'Photosynthesis', 'How Blockchain Works'];
}
