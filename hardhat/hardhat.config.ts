import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import '@fhevm/hardhat-plugin';
import '@nomicfoundation/hardhat-toolbox';

import type { HardhatUserConfig } from 'hardhat/config';
import { subtask } from 'hardhat/config';
import { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } from 'hardhat/builtin-tasks/task-names';

subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async (args: any, hre: any, runSuper: any) => {
  if (process.env.HARDHAT_USE_NODE_MODULES_SOLC === 'true' && args.solcVersion === '0.8.24') {
    const compilerPath = resolve(process.cwd(), 'node_modules/solc/soljson.js');
    return {
      compilerPath,
      isSolcJs: true,
      version: args.solcVersion,
      longVersion: '0.8.24'
    };
  }
  return runSuper();
});

function loadDeployerPrivateKey(): string | undefined {
  const env = process.env.DEPLOYER_PRIVATE_KEY;
  if (env && env.trim().length > 0) {
    return env.trim().replace(/^0x/, '');
  }

  const p = resolve(process.cwd(), '../privatekey.txt');
  if (!existsSync(p)) return undefined;

  const raw = readFileSync(p, 'utf8').trim().replace(/^0x/, '');
  if (raw.length === 0) return undefined;

  // Do not log the key.
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new Error('Invalid private key format in ../privatekey.txt. Expected 64 hex chars, no trailing dot/spaces.');
  }

  return raw;
}

const pk = loadDeployerPrivateKey();

const config: HardhatUserConfig = {
  solidity: {
    version: '0.8.24',
    settings: {
      optimizer: { enabled: true, runs: 200 }
    }
  },
  networks: {
    localhost: {
      url: 'http://127.0.0.1:8545'
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || 'https://eth-sepolia.public.blastapi.io',
      chainId: 11155111,
      accounts: pk ? [`0x${pk}`] : []
    }
  }
};

export default config;
