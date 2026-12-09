import type { Extras } from '@/lib/study-schema';

export type ConceptDiagramType = 'ts' | 'pv' | 'calorimetry' | 'thermodynamics' | 'process' | 'none';

export function conceptDiagramType(topic: string): ConceptDiagramType {
  const value = topic.toLowerCase();
  if (/\bt[- ]s\b|temperature.*entropy|entropy.*temperature|entropy graph/.test(value)) return 'ts';
  if (/\bp[- ]v\b|pressure.*volume|volume.*pressure|pv diagram/.test(value)) return 'pv';
  if (/calorimeter|calorimetry/.test(value)) return 'calorimetry';
  if (/thermodynamic|entropy|heat engine|carnot/.test(value)) return 'thermodynamics';
  return 'process';
}

export function ConceptDiagram({ topic, fallback }: { topic: string; fallback: Extras['diagram'] }) {
  const type = conceptDiagramType(topic);
  const title = type === 'ts' ? 'Temperature–Entropy (T–S) Diagram' : type === 'pv' ? 'Pressure–Volume (P–V) Diagram' : type === 'calorimetry' ? 'Calorimetry Setup' : type === 'thermodynamics' ? 'Heat Engine Cycle' : fallback.title;

  if (type === 'calorimetry') return <section className="study-card" aria-label="Calorimetry diagram" style={{ marginTop: 20 }}><div className="card-top"><h2>{title}</h2></div><svg viewBox="0 0 520 300" role="img" aria-label="Labeled calorimeter heat exchange setup" style={{ width: '100%', height: 'auto', display: 'block' }}><defs><marker id="heat-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#e58c35" /></marker></defs><rect x="70" y="55" width="380" height="190" rx="18" fill="#f7f7ff" stroke="#6d67c8" strokeWidth="3"/><rect x="130" y="95" width="260" height="110" rx="12" fill="#fff" stroke="#8a86d8" strokeWidth="2"/><rect x="205" y="115" width="110" height="70" rx="8" fill="#e6f1ff" stroke="#5b82b8" strokeWidth="2"/><text x="260" y="142" textAnchor="middle" fontSize="16" fill="#24324a">Hot sample</text><text x="260" y="164" textAnchor="middle" fontSize="14" fill="#24324a">Heat flows out</text><text x="260" y="225" textAnchor="middle" fontSize="15" fill="#24324a">Water + calorimeter</text><path d="M205 150 H175" stroke="#e58c35" strokeWidth="5" markerEnd="url(#heat-arrow)"/><path d="M315 150 H345" stroke="#e58c35" strokeWidth="5" markerEnd="url(#heat-arrow)"/><text x="260" y="36" textAnchor="middle" fontSize="16" fill="#24324a">Insulated outer container</text></svg></section>;

  const pv = type === 'pv';
  const ts = type === 'ts';
  const xLabel = pv ? 'Volume (V)' : ts ? 'Entropy (S)' : 'Heat transfer / process';
  const yLabel = pv ? 'Pressure (P)' : ts ? 'Temperature (T)' : 'Temperature / state';

  return <section className="study-card" aria-label="Concept diagram" style={{ marginTop: 20 }}><div className="card-top"><h2>{title}</h2></div><svg viewBox="0 0 520 330" role="img" aria-label={`${title} with labeled axes and cycle states`} style={{ width: '100%', height: 'auto', display: 'block' }}><defs><marker id="axis-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#24324a" /></marker><marker id="cycle-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#6d67c8" /></marker></defs><line x1="75" y1="260" x2="470" y2="260" stroke="#24324a" strokeWidth="2.5" markerEnd="url(#axis-arrow)"/><line x1="75" y1="260" x2="75" y2="45" stroke="#24324a" strokeWidth="2.5" markerEnd="url(#axis-arrow)"/><text x="270" y="300" textAnchor="middle" fontSize="16" fill="#24324a">{xLabel}</text><text x="25" y="170" textAnchor="middle" fontSize="16" fill="#24324a" transform="rotate(-90 25 170)">{yLabel}</text><path d="M120 220 C150 120 250 75 330 125 C405 175 390 235 300 235 C210 235 145 230 120 220" fill="#e7e7ff" fillOpacity="0.75" stroke="#6d67c8" strokeWidth="4" markerEnd="url(#cycle-arrow)"/><circle cx="120" cy="220" r="7" fill="#fff" stroke="#6d67c8" strokeWidth="3"/><circle cx="330" cy="125" r="7" fill="#fff" stroke="#6d67c8" strokeWidth="3"/><circle cx="300" cy="235" r="7" fill="#fff" stroke="#6d67c8" strokeWidth="3"/><text x="102" y="210" fontSize="14" fill="#24324a">A</text><text x="340" y="118" fontSize="14" fill="#24324a">B</text><text x="310" y="252" fontSize="14" fill="#24324a">C</text><text x="400" y="205" fontSize="14" fill="#e58c35">Heat flow Q</text></svg></section>;
}
