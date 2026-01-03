import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearHistory, formatTime, loadHistory, shortAddr } from '../lib/historyStore';

export default function HistoryPage() {
  const [tick, setTick] = useState(0);

  const records = useMemo(() => {
    void tick;
    return loadHistory();
  }, [tick]);

  useEffect(() => {
    const onStorage = () => setTick((x) => x + 1);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const onClear = useCallback(() => {
    clearHistory();
    setTick((x) => x + 1);
  }, []);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <div className="row">
          <div>
            <div className="cardTitle">History</div>
            <div className="muted">Stored locally. Useful for demos and UX flow.</div>
          </div>
          <div className="spacer" />
          <button onClick={onClear} disabled={records.length === 0}>
            Clear
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="card">
          <div className="muted">No records yet. Go to Analyze and run an inference.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {records.map((r) => (
            <div key={r.id} className="card">
              <div className="row">
                <div style={{ flex: 1 }}>
                  <div className="muted">{formatTime(r.createdAt)}</div>
                  <div style={{ marginTop: 8, fontWeight: 800 }}>{r.textPreview}</div>
                  <div style={{ marginTop: 10 }} className="row">
                    <div className="pill">Status: {r.status}</div>
                    <div className="pill">Contract: {shortAddr(r.contractAddress)}</div>
                    <div className="pill">Tx: {r.txHash ? shortAddr(r.txHash) : '-'}</div>
                  </div>
                  {r.errorMessage ? (
                    <div style={{ marginTop: 10 }} className="status">
                      {r.errorMessage}
                    </div>
                  ) : null}
                </div>

                {r.txHash ? (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(r.txHash!);
                    }}
                  >
                    Copy tx
                  </button>
                ) : null}
              </div>

              <div style={{ marginTop: 12 }} className="muted">
                Features: [{r.features.join(', ')}] → Quantized: [{r.quantized.join(', ')}]
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
