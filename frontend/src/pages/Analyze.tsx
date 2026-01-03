import { useCallback, useMemo, useState } from 'react';
import {
  useAccount,
  useChainId,
  useConnect,
  useDisconnect,
  usePublicClient,
  useWalletClient
} from 'wagmi';
import { injected } from 'wagmi/connectors';
import { ensureHardhatNetwork } from '../lib/walletNetwork';
import { addRecord, updateRecord } from '../lib/historyStore';

const CONTRACT_ADDRESS = import.meta.env.VITE_PRIVACY_SENTIMENT_ADDRESS || '';

function quantizeToU16(v: number, scale: number) {
  const x = Math.round(v * scale);
  const clamped = Math.max(0, Math.min(65535, x));
  return clamped;
}

export default function Analyze() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  const [text, setText] = useState('I love this project');
  const [status, setStatus] = useState<string>('');
  const [features, setFeatures] = useState<[number, number, number, number]>([
    0.12,
    -0.5,
    0.2,
    0.01
  ]);

  const missing = useMemo(() => {
    const m: string[] = [];
    if (!CONTRACT_ADDRESS) {
      m.push('Missing contract address (VITE_PRIVACY_SENTIMENT_ADDRESS). If you recently deployed, restart Vite dev server.');
    }
    if (!isConnected || !address) m.push('Wallet not connected');
    if (!walletClient) m.push('Wallet client not ready (MetaMask approval missing)');
    if (!publicClient) m.push('Public client not ready');
    if (chainId !== 1337) m.push(`Wrong network (current chainId=${chainId}, expected 1337)`);
    return m;
  }, [CONTRACT_ADDRESS, isConnected, address, walletClient, publicClient, chainId]);

  const canRun = missing.length === 0;

  const featureU16 = useMemo(() => {
    const scale = 64;
    return [
      quantizeToU16(features[0], scale),
      quantizeToU16(features[1] + 1, scale),
      quantizeToU16(features[2], scale),
      quantizeToU16(features[3], scale)
    ] as const;
  }, [features]);

  const onConnect = useCallback(() => {
    connect({ connector: injected() });
  }, [connect]);

  const onSwitchNetwork = useCallback(async () => {
    try {
      setStatus('Switching wallet to Hardhat Local (31337)...');
      await ensureHardhatNetwork();
      setStatus('Network ready.');
    } catch (e: any) {
      setStatus(`Network switch failed: ${e?.message ?? String(e)}`);
    }
  }, []);

  const onPredict = useCallback(async () => {
    if (!canRun) {
      setStatus(`Cannot run:\n- ${missing.join('\n- ')}`);
      return;
    }

    const now = Date.now();
    const id = `${now}-${Math.random().toString(16).slice(2)}`;
    addRecord({
      id,
      createdAt: now,
      textPreview: text.length > 120 ? `${text.slice(0, 120)}…` : text,
      features,
      quantized: [featureU16[0], featureU16[1], featureU16[2], featureU16[3]],
      contractAddress: CONTRACT_ADDRESS,
      status: 'draft'
    });
    window.dispatchEvent(new Event('emotion_ai_history_updated'));

    try {
      await ensureHardhatNetwork();
    } catch {
      // ignore, user might have a different wallet; the tx will fail with a clear error.
    }

    setStatus('Sending transaction (predictLocal on localhost)...');

    const abi = [
      {
        type: 'function',
        name: 'predictLocal',
        stateMutability: 'nonpayable',
        inputs: [
          { name: 'f0', type: 'uint16' },
          { name: 'f1', type: 'uint16' },
          { name: 'f2', type: 'uint16' },
          { name: 'f3', type: 'uint16' }
        ],
        outputs: []
      }
    ] as const;

    try {
      const hash = await walletClient!.writeContract({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi,
        functionName: 'predictLocal',
        args: [
          Number(featureU16[0]),
          Number(featureU16[1]),
          Number(featureU16[2]),
          Number(featureU16[3])
        ]
      });

      updateRecord(id, { status: 'submitted', txHash: hash });
      window.dispatchEvent(new Event('emotion_ai_history_updated'));
      setStatus(`Tx sent: ${hash}. Waiting confirmation...`);

      await publicClient!.waitForTransactionReceipt({ hash });
      updateRecord(id, { status: 'confirmed' });
      window.dispatchEvent(new Event('emotion_ai_history_updated'));
      setStatus('Confirmed. Saved encrypted result on-chain.');
    } catch (e: any) {
      updateRecord(id, { status: 'failed', errorMessage: e?.message ?? String(e) });
      window.dispatchEvent(new Event('emotion_ai_history_updated'));
      setStatus(`Failed: ${e?.message ?? String(e)}`);
    }
  }, [canRun, missing, text, features, featureU16, publicClient, walletClient]);

  return (
    <div className="grid">
      <section className="card">
        <div className="cardTitle">Analyze sentiment</div>
        <div className="muted">
          This is a local demo. Text never leaves your device. Features are quantized, then sent to the
          contract.
        </div>

        <div className="row" style={{ marginTop: 14 }}>
          {!isConnected ? (
            <button className="primary" onClick={onConnect}>
              Connect MetaMask
            </button>
          ) : (
            <button onClick={() => disconnect()}>Disconnect</button>
          )}
          <button onClick={onSwitchNetwork}>Switch to Localhost 31337</button>
          <div className="spacer" />
          <div className="pill">{isConnected ? address : 'Not connected'}</div>
        </div>

        <label>Input text (local only)</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} />

        <label>Local feature vector (demo)</label>
        <div className="grid4">
          {features.map((v, i) => (
            <input
              key={i}
              type="number"
              step="0.01"
              value={v}
              onChange={(e) => {
                const next = [...features] as [number, number, number, number];
                next[i] = Number(e.target.value);
                setFeatures(next);
              }}
            />
          ))}
        </div>

        <div className="row" style={{ marginTop: 14 }}>
          <button className="primary" onClick={onPredict} disabled={!canRun}>
            Run inference
          </button>
          <div className="spacer" />
          <div className="pill">Contract: {CONTRACT_ADDRESS.slice(0, 10)}…</div>
        </div>

        {!canRun ? (
          <div style={{ marginTop: 12 }} className="status">
            Disabled because:
            {'\n'}- {missing.join('\n- ')}
          </div>
        ) : null}

        {status ? <div className="status">{status}</div> : null}
      </section>

      <section className="card">
        <div className="cardTitle">Pipeline</div>
        <div className="muted">
          1) Local model → vector
          <br />
          2) Quantize → uint16
          <br />
          3) On-chain encrypt (demo) → fhEVM compute
          <br />
          4) Store encrypted score/label
        </div>
      </section>
    </div>
  );
}
