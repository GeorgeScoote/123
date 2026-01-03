import { useCallback, useState } from 'react';
import { useAccount, useChainId } from 'wagmi';
import { ensureHardhatNetwork, HARDHAT_CHAIN_ID_DEC } from '../lib/walletNetwork';

const CONTRACT_ADDRESS = import.meta.env.VITE_PRIVACY_SENTIMENT_ADDRESS || '';

export default function Settings() {
  const { isConnected, address } = useAccount();
  const chainId = useChainId();
  const [status, setStatus] = useState('');

  const onEnsureHardhat = useCallback(async () => {
    try {
      setStatus('Adding/switching to Hardhat Local...');
      await ensureHardhatNetwork();
      setStatus('Hardhat Local ready.');
    } catch (e: any) {
      setStatus(e?.message ?? String(e));
    }
  }, []);

  return (
    <div className="grid">
      <section className="card">
        <div className="cardTitle">Wallet & Network</div>
        <div className="muted">
          If MetaMask can’t connect, it’s almost always a network mismatch.
          This button will add/switch to Localhost 8545 (chainId 1337).
        </div>

        <div style={{ marginTop: 12 }} className="row">
          <div className="pill">Connected: {isConnected ? 'Yes' : 'No'}</div>
          <div className="pill">ChainId: {chainId}</div>
          <div className="pill">Expected: {HARDHAT_CHAIN_ID_DEC}</div>
        </div>
        <div style={{ marginTop: 8 }} className="muted">Account: {address ?? '-'}</div>

        <div style={{ marginTop: 14 }} className="row">
          <button className="primary" onClick={onEnsureHardhat}>Switch to Hardhat Local</button>
        </div>

        {status ? <div className="status">{status}</div> : null}
      </section>

      <section className="card">
        <div className="cardTitle">Contract</div>
        <div className="muted">
          Frontend reads contract address from <code>.env</code>.
        </div>
        <div style={{ marginTop: 12 }} className="pill">{CONTRACT_ADDRESS || '(missing)'}</div>
      </section>
    </div>
  );
}
