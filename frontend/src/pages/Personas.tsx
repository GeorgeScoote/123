import { useMemo, useState } from 'react';
import { loadHistory } from '../lib/historyStore';

type Persona = {
  id: string;
  name: string;
  description: string;
  featureBias: [number, number, number, number];
};

const PERSONAS: Persona[] = [
  {
    id: 'builder',
    name: 'Builder',
    description: 'Optimistic, impact-driven, reacts strongly to progress updates.',
    featureBias: [0.2, -0.1, 0.15, 0.05]
  },
  {
    id: 'skeptic',
    name: 'Skeptic',
    description: 'Risk-sensitive, negative sentiment spikes when uncertainty is high.',
    featureBias: [-0.1, -0.2, 0.0, 0.02]
  },
  {
    id: 'supporter',
    name: 'Supporter',
    description: 'Stable positive sentiment, small variance and higher trust baseline.',
    featureBias: [0.15, 0.05, 0.1, 0.0]
  }
];

export default function Personas() {
  const [active, setActive] = useState<Persona>(PERSONAS[0]);
  const history = useMemo(() => loadHistory(), []);

  const recommended = useMemo(() => {
    // Toy heuristic: select persona whose bias is closest to the average feature vector.
    if (history.length === 0) return PERSONAS[0];
    const avg = [0, 0, 0, 0];
    for (const r of history) {
      avg[0] += r.features[0];
      avg[1] += r.features[1];
      avg[2] += r.features[2];
      avg[3] += r.features[3];
    }
    avg[0] /= history.length;
    avg[1] /= history.length;
    avg[2] /= history.length;
    avg[3] /= history.length;

    let best = PERSONAS[0];
    let bestScore = Number.POSITIVE_INFINITY;
    for (const p of PERSONAS) {
      const d =
        Math.abs(avg[0] - p.featureBias[0]) +
        Math.abs(avg[1] - p.featureBias[1]) +
        Math.abs(avg[2] - p.featureBias[2]) +
        Math.abs(avg[3] - p.featureBias[3]);
      if (d < bestScore) {
        bestScore = d;
        best = p;
      }
    }
    return best;
  }, [history]);

  return (
    <div className="grid">
      <section className="card">
        <div className="cardTitle">Personas</div>
        <div className="muted">
          A team-style UX for emotion profiling. Later we can make this fully private by storing persona
          signals encrypted on-chain.
        </div>

        <div style={{ marginTop: 14 }} className="row">
          <div className="pill">Recommended: {recommended.name}</div>
          <div className="pill">Data points: {history.length}</div>
        </div>

        <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              className={p.id === active.id ? 'primary' : ''}
              onClick={() => setActive(p)}
            >
              {p.name}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="cardTitle">Persona detail</div>
        <div style={{ fontSize: 18, fontWeight: 900 }}>{active.name}</div>
        <div className="muted" style={{ marginTop: 8 }}>
          {active.description}
        </div>

        <div style={{ marginTop: 16 }} className="muted">
          Feature bias (demo): [{active.featureBias.join(', ')}]
        </div>

        <div style={{ marginTop: 14 }} className="status">
          Team note: This page is meant to look like an internal tool used by product + ML + privacy
          engineers.
        </div>
      </section>
    </div>
  );
}
