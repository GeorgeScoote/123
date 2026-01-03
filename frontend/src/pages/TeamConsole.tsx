import { useMemo, useState } from 'react';
import { loadHistory } from '../lib/historyStore';

type Member = {
  id: string;
  name: string;
  role: 'PM' | 'ML' | 'Privacy' | 'Frontend' | 'Backend';
  active: boolean;
};

const DEFAULT_TEAM: Member[] = [
  { id: 'm1', name: 'Ava', role: 'PM', active: true },
  { id: 'm2', name: 'Bo', role: 'ML', active: true },
  { id: 'm3', name: 'Chen', role: 'Privacy', active: true },
  { id: 'm4', name: 'Dana', role: 'Frontend', active: true },
  { id: 'm5', name: 'Eli', role: 'Backend', active: false }
];

export default function TeamConsole() {
  const [team, setTeam] = useState<Member[]>(DEFAULT_TEAM);
  const history = useMemo(() => loadHistory(), []);

  const audit = useMemo(() => {
    const confirmed = history.filter((h) => h.status === 'confirmed').length;
    const failed = history.filter((h) => h.status === 'failed').length;
    return { confirmed, failed, total: history.length };
  }, [history]);

  return (
    <div className="grid">
      <section className="card">
        <div className="cardTitle">Team Console</div>
        <div className="muted">
          A “team-like” admin console used during internal demos. (Local-only; no security model yet.)
        </div>

        <div style={{ marginTop: 14 }} className="row">
          <div className="pill">Total tx: {audit.total}</div>
          <div className="pill">Confirmed: {audit.confirmed}</div>
          <div className="pill">Failed: {audit.failed}</div>
        </div>

        <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
          {team.map((m) => (
            <div key={m.id} className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 800 }}>{m.name}</div>
                <div className="muted">{m.role}</div>
              </div>
              <button
                onClick={() =>
                  setTeam((prev) =>
                    prev.map((x) => (x.id === m.id ? { ...x, active: !x.active } : x))
                  )
                }
                className={m.active ? 'primary' : ''}
              >
                {m.active ? 'Active' : 'Inactive'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="cardTitle">Operational notes</div>
        <div className="status">
          - Local demo focuses on end-to-end flow.
          {'\n'}- In production: role-based access control, encrypted audit logs, KMS-backed decryption.
          {'\n'}- Next: wire Team Console settings into contract governance.
        </div>
      </section>
    </div>
  );
}
