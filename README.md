# Sentiment fhEVM Demo

Emotion AI demo app using Zama fhEVM-style encrypted computation.

This repository is intentionally set up to run **locally first** (Hardhat localhost) to validate the full end-to-end product flow:

- Wallet connect (MetaMask)
- Local network switching
- On-chain (mock) encrypted computation
- Product UI dashboards (history + BI insights)

Later, it can be extended to Sepolia with real encrypted inputs via Zama Relayer.

## Structure
- hardhat: smart contracts + tests + deployment
- frontend: React demo UI

## What is implemented

- **Smart contract**: `PrivacySentiment.sol`
  - `predictLocal(uint16...)`: local demo entry that encrypts plaintext features on-chain and runs encrypted computation.
  - `predict(externalEuint16..., bytes proof)`: reserved for later Sepolia/Relayer flow.
  - `setThreshold(uint32)`: tune decision threshold.
- **Frontend** (multi-page, team-style UI)
  - Dashboard / Analyze / History / Insights / Personas / Model Lab / Team Console / Settings
  - Local history stored in browser `localStorage`
  - CN/EN language toggle

## Prerequisites
- Node.js LTS (v20 recommended)

## Quick start (Local demo)

### 1) Start Hardhat localhost

In one terminal:

```bash
npm --prefix "/Users/co/Desktop/zama dev/hardhat" install
npm --prefix "/Users/co/Desktop/zama dev/hardhat" run compile
HARDHAT_DISABLE_TELEMETRY_PROMPT=true npm --prefix "/Users/co/Desktop/zama dev/hardhat" run node
```

### 2) Deploy contract to localhost

In another terminal:

```bash
npm --prefix "/Users/co/Desktop/zama dev/hardhat" run deploy:localhost
```

This prints the deployed contract address. Put it into `frontend/.env`:

```env
VITE_PRIVACY_SENTIMENT_ADDRESS=0x...
```

### 3) Start frontend

```bash
npm --prefix "/Users/co/Desktop/zama dev/frontend" install
npm --prefix "/Users/co/Desktop/zama dev/frontend" run dev
```

Open:

- http://localhost:3000

## Demo script (what to show in a recording)

1. **Settings**: click "Switch to Localhost 8545" (MetaMask chainId=1337)
2. **Analyze**: connect MetaMask, click "Run inference"
3. **History**: show new record transitions draft → submitted → confirmed
4. **Insights**: show BI filters + trend sparkline + status distribution
5. **Model Lab**: update threshold (contract write)
6. **Team Console**: show team view + operational notes

## Troubleshooting

- **Run inference disabled**
  - Ensure MetaMask is connected
  - Ensure network is `Localhost 8545 (chainId=1337)`
  - Ensure `frontend/.env` has `VITE_PRIVACY_SENTIMENT_ADDRESS` and Vite server was restarted after editing
- **Port 8545 already in use**
  - Stop the other local chain process or change ports
- **Hardhat compiler download error (HH501)**
  - This project is configured to compile offline using local `solc-js`.

## Private key
Create `privatekey.txt` (no spaces, no trailing dot) containing a single 64-hex private key, or use env var `DEPLOYER_PRIVATE_KEY`.

## Security / Git hygiene

- Do NOT commit `privatekey.txt` or `frontend/.env`
- `.gitignore` is included to prevent accidental commits
