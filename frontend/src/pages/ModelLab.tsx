import { useCallback, useMemo, useState } from 'react';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';

const CONTRACT_ADDRESS = import.meta.env.VITE_PRIVACY_SENTIMENT_ADDRESS || '';

export default function ModelLab() {
  const { isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  const [threshold, setThreshold] = useState(0);
  const [status, setStatus] = useState('');

  const canWrite = isConnected && !!walletClient && !!publicClient && !!CONTRACT_ADDRESS;

  const abi = useMemo(
    () =>
      [
        {
          type: 'function',
          name: 'setThreshold',
          stateMutability: 'nonpayable',
          inputs: [{ name: 'newThreshold', type: 'uint32' }],
          outputs: []
        }
      ] as const,
    []
  );

  const onSetThreshold = useCallback(async () => {
    if (!canWrite) {
      setStatus('Connect wallet and ensure contract address is configured.');
      return;
    }

    try {
      setStatus('Sending setThreshold tx...');
      const hash = await walletClient!.writeContract({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi,
        functionName: 'setThreshold',
        args: [Number(threshold)]
      });
      setStatus(`Tx: ${hash}. Waiting...`);
      await publicClient!.waitForTransactionReceipt({ hash });
      setStatus('Updated threshold (local demo).');
    } catch (e: any) {
      setStatus(e?.message ?? String(e));
    }
  }, [canWrite, walletClient, publicClient, abi, threshold]);

  return (
    <div className="grid">
      <section className="card">
        <div className="cardTitle">Model Lab</div>
        <div className="muted">
          Internal tool for ML/crypto engineers. For local demo, we can tune a plaintext threshold that
          gates the encrypted label.
        </div>

        <label>Threshold (uint32)</label>
        <input type="number" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />

        <div className="row" style={{ marginTop: 12 }}>
          <button className="primary" onClick={onSetThreshold} disabled={!canWrite}>
            Update threshold
          </button>
          <div className="spacer" />
          <div className="pill">Contract: {CONTRACT_ADDRESS.slice(0, 10)}…</div>
        </div>

        {status ? <div className="status">{status}</div> : null}
      </section>

      <section className="card">
        <div className="cardTitle">Notes</div>
        <div className="muted">
          - In Sepolia mode, weights/threshold changes should be protected (admin / DAO)
          <br />
          - Here it’s open for fast iteration
        </div>
      </section>
    </div>
  );
}
