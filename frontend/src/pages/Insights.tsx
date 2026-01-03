import { useEffect, useMemo, useState } from 'react';
import { formatTime, loadHistory, shortAddr } from '../lib/historyStore';

type TimeRange = '24h' | '7d' | '30d' | 'all';
type SortKey = 'newest' | 'oldest' | 'status';
type StatusFilter = 'all' | 'draft' | 'submitted' | 'confirmed' | 'failed';

function avg(xs: number[]) {
  if (xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function clamp01(x: number) {
  return Math.max(0, Math.min(1, x));
}

function Sparkline({ values }: { values: number[] }) {
  const path = useMemo(() => {
    if (values.length <= 1) return '';
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = Math.max(1e-6, max - min);
    const w = 220;
    const h = 44;
    const step = w / (values.length - 1);

    const pts = values.map((v, i) => {
      const t = (v - min) / span;
      const x = i * step;
      const y = h - clamp01(t) * (h - 6) - 3;
      return [x, y] as const;
    });

    return `M ${pts[0]![0].toFixed(2)} ${pts[0]![1].toFixed(2)} ` +
      pts.slice(1).map(([x, y]) => `L ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  }, [values]);

  return (
    <svg width={240} height={50} viewBox="0 0 240 50">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="rgba(124,92,255,0.95)" />
          <stop offset="1" stopColor="rgba(0,209,255,0.8)" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="url(#g)" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

export default function Insights() {
  const [tick, setTick] = useState(0);
  const [range, setRange] = useState<TimeRange>('7d');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');

  useEffect(() => {
    const onCustom = () => setTick((x) => x + 1);
    const onVisibility = () => setTick((x) => x + 1);
    window.addEventListener('emotion_ai_history_updated', onCustom as any);
    window.addEventListener('focus', onVisibility);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('emotion_ai_history_updated', onCustom as any);
      window.removeEventListener('focus', onVisibility);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const history = useMemo(() => {
    void tick;
    return loadHistory();
  }, [tick]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const lower =
      range === '24h'
        ? now - 24 * 60 * 60 * 1000
        : range === '7d'
          ? now - 7 * 24 * 60 * 60 * 1000
          : range === '30d'
            ? now - 30 * 24 * 60 * 60 * 1000
            : 0;

    const qq = q.trim().toLowerCase();

    let xs = history.filter((r) => r.createdAt >= lower);
    if (status !== 'all') xs = xs.filter((r) => r.status === status);
    if (qq) xs = xs.filter((r) => r.textPreview.toLowerCase().includes(qq) || (r.txHash ?? '').toLowerCase().includes(qq));

    xs = [...xs];
    if (sort === 'newest') xs.sort((a, b) => b.createdAt - a.createdAt);
    if (sort === 'oldest') xs.sort((a, b) => a.createdAt - b.createdAt);
    if (sort === 'status') xs.sort((a, b) => a.status.localeCompare(b.status) || b.createdAt - a.createdAt);
    return xs;
  }, [history, range, status, q, sort]);

  const kpis = useMemo(() => {
    const confirmed = filtered.filter((r) => r.status === 'confirmed').length;
    const failed = filtered.filter((r) => r.status === 'failed').length;
    const submitted = filtered.filter((r) => r.status === 'submitted').length;
    const draft = filtered.filter((r) => r.status === 'draft').length;

    const f0 = filtered.map((r) => r.features[0]);
    const f1 = filtered.map((r) => r.features[1]);
    const f2 = filtered.map((r) => r.features[2]);
    const f3 = filtered.map((r) => r.features[3]);

    return {
      total: filtered.length,
      confirmed,
      failed,
      submitted,
      draft,
      avgF0: avg(f0),
      avgF1: avg(f1),
      avgF2: avg(f2),
      avgF3: avg(f3)
    };
  }, [filtered]);

  const trend = useMemo(() => {
    // Bucket counts into 12 steps across chosen range.
    const now = Date.now();
    const spanMs =
      range === '24h'
        ? 24 * 60 * 60 * 1000
        : range === '7d'
          ? 7 * 24 * 60 * 60 * 1000
          : range === '30d'
            ? 30 * 24 * 60 * 60 * 1000
            : Math.max(24 * 60 * 60 * 1000, now - Math.min(...(history.map((h) => h.createdAt).concat([now]))));
    const steps = 12;
    const start = now - spanMs;
    const bucket = new Array(steps).fill(0);
    for (const r of filtered) {
      const t = clamp01((r.createdAt - start) / spanMs);
      const i = Math.min(steps - 1, Math.max(0, Math.floor(t * steps)));
      bucket[i] += 1;
    }
    return bucket;
  }, [filtered, range, history]);

  const statusBars = useMemo(() => {
    const items = [
      ['confirmed', kpis.confirmed],
      ['submitted', kpis.submitted],
      ['draft', kpis.draft],
      ['failed', kpis.failed]
    ] as const;
    const max = Math.max(1, ...items.map((x) => x[1]));
    return items.map(([name, value]) => ({ name, value, pct: value / max }));
  }, [kpis]);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <div className="row">
          <div>
            <div className="cardTitle">Insights (BI)</div>
            <div className="muted">Filters, sorting, trend and distribution charts based on local history.</div>
          </div>
          <div className="spacer" />
          <div className="pill">Range: {range}</div>
          <div className="pill">Rows: {filtered.length}</div>
        </div>

        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
          <div>
            <label>Time range</label>
            <select value={range} onChange={(e) => setRange(e.target.value as TimeRange)} style={{ width: '100%', padding: '10px 12px', borderRadius: 12, background: 'rgba(0,0,0,0.25)', color: 'rgba(248,250,252,0.92)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7d</option>
              <option value="30d">Last 30d</option>
              <option value="all">All</option>
            </select>
          </div>
          <div>
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} style={{ width: '100%', padding: '10px 12px', borderRadius: 12, background: 'rgba(0,0,0,0.25)', color: 'rgba(248,250,252,0.92)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <option value="all">All</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="confirmed">Confirmed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label>Sort</label>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} style={{ width: '100%', padding: '10px 12px', borderRadius: 12, background: 'rgba(0,0,0,0.25)', color: 'rgba(248,250,252,0.92)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="status">Status</option>
            </select>
          </div>
          <div>
            <label>Search</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="text or tx hash" />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <div className="card">
          <div className="muted">Total (filtered)</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{kpis.total}</div>
        </div>
        <div className="card">
          <div className="muted">Confirmed</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{kpis.confirmed}</div>
        </div>
        <div className="card">
          <div className="muted">Failed</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{kpis.failed}</div>
        </div>
        <div className="card">
          <div className="muted">Trend</div>
          <div style={{ marginTop: 8 }}>
            <Sparkline values={trend} />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="cardTitle">Status distribution</div>
          <div className="muted">Scaled bars (max within current filter).</div>
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {statusBars.map((b) => (
              <div key={b.name} className="row">
                <div className="pill" style={{ width: 110, textAlign: 'center' }}>{b.name}</div>
                <div style={{ flex: 1, height: 12, borderRadius: 999, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(0,0,0,0.22)', overflow: 'hidden' }}>
                  <div style={{ width: `${(b.pct * 100).toFixed(1)}%`, height: '100%', background: 'linear-gradient(90deg, rgba(124,92,255,0.95), rgba(0,209,255,0.65))' }} />
                </div>
                <div className="pill" style={{ width: 70, textAlign: 'center' }}>{b.value}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14 }} className="muted">
            Feature averages: f0={kpis.avgF0.toFixed(2)}, f1={kpis.avgF1.toFixed(2)}, f2={kpis.avgF2.toFixed(2)}, f3={kpis.avgF3.toFixed(2)}
          </div>
        </div>

        <div className="card">
          <div className="cardTitle">Recent records</div>
          <div className="muted">Top 8 items after filters & sorting.</div>
          <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
            {filtered.slice(0, 8).map((r) => (
              <div key={r.id} style={{ padding: 10, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.15)' }}>
                <div className="row">
                  <div className="pill" style={{ fontSize: 11, padding: '2px 8px' }}>{r.status}</div>
                  <div className="spacer" />
                  <div className="muted" style={{ fontSize: 11 }}>{formatTime(r.createdAt)}</div>
                </div>
                <div style={{ marginTop: 6, fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>{r.textPreview}</div>
                <div style={{ marginTop: 8 }} className="row">
                  <div className="pill" style={{ fontSize: 10, padding: '2px 6px' }}>{shortAddr(r.contractAddress)}</div>
                  <div className="pill" style={{ fontSize: 10, padding: '2px 6px' }}>{r.txHash ? shortAddr(r.txHash) : '-'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
