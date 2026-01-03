import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useChainId } from 'wagmi';
import { Activity, Hash, Layers, Sparkles } from 'lucide-react';
import StatCard from '../components/StatCard';
import { formatTime, loadHistory, shortAddr } from '../lib/historyStore';

const CONTRACT_ADDRESS = import.meta.env.VITE_PRIVACY_SENTIMENT_ADDRESS || '';

export default function Dashboard() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();

  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onVisibility = () => setTick((x) => x + 1);
    const onStorage = () => setTick((x) => x + 1);
    const onCustom = () => setTick((x) => x + 1);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('storage', onStorage);
    window.addEventListener('emotion_ai_history_updated', onCustom as any);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('emotion_ai_history_updated', onCustom as any);
    };
  }, []);

  const history = useMemo(() => {
    void tick;
    return loadHistory();
  }, [tick]);
  const latest = history[0];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <StatCard
          title="Analyses"
          value={history.length}
          icon={<Activity size={18} />}
          footer="Saved locally in your browser"
        />
        <StatCard
          title="Network"
          value={chainId}
          icon={<Layers size={18} />}
          footer="Hardhat Local expected"
        />
        <StatCard
          title="Contract"
          value={shortAddr(CONTRACT_ADDRESS)}
          icon={<Hash size={18} />}
          footer="Loaded from .env"
        />
        <StatCard
          title="Wallet"
          value={isConnected ? 'Connected' : 'Disconnected'}
          icon={<Sparkles size={18} />}
          footer={isConnected ? shortAddr(address) : 'Connect in Analyze'}
        />
      </div>

      <div className="grid">
        <section className="card">
          <div className="cardTitle">Latest activity</div>
          {latest ? (
            <div>
              <div className="muted">{formatTime(latest.createdAt)}</div>
              <div style={{ marginTop: 10, fontWeight: 700 }}>{latest.textPreview}</div>
              <div style={{ marginTop: 10 }} className="row">
                <div className="pill">Status: {latest.status}</div>
                <div className="pill">Tx: {latest.txHash ? shortAddr(latest.txHash) : '-'}</div>
              </div>
              <div style={{ marginTop: 14 }} className="row">
                <Link to="/analyze">
                  <button className="primary">Run new analysis</button>
                </Link>
                <Link to="/history">
                  <button>View history</button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="muted">
              No analyses yet. Go to <b>Analyze</b> to run your first encrypted inference.
            </div>
          )}
        </section>

        <section className="card">
          <div className="cardTitle">How it works (local mode)</div>
          <div className="muted">
            - Text stays on your device
            <br />
            - Features are quantized to uint16
            <br />
            - Contract encrypts features on-chain (demo) and computes on ciphertext
            <br />
            - Results are stored encrypted with ACL permissions
          </div>
          <div style={{ marginTop: 14 }} className="muted">
            Next: switch to Sepolia real encryption + Relayer SDK for production-like privacy.
          </div>
        </section>
      </div>
    </div>
  );
}
