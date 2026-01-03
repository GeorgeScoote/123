export const HARDHAT_CHAIN_ID_DEC = 1337;
export const HARDHAT_CHAIN_ID_HEX = '0x539';

export async function ensureHardhatNetwork() {
  const eth = (window as any).ethereum;
  if (!eth?.request) {
    throw new Error('No injected wallet found. Please install MetaMask.');
  }

  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: HARDHAT_CHAIN_ID_HEX }]
    });
    return;
  } catch (err: any) {
    // 4902 = Unrecognized chain
    if (err?.code !== 4902) throw err;
  }

  await eth.request({
    method: 'wallet_addEthereumChain',
    params: [
      {
        chainId: HARDHAT_CHAIN_ID_HEX,
        chainName: 'Localhost 8545',
        rpcUrls: ['http://127.0.0.1:8545'],
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
      }
    ]
  });

  await eth.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: HARDHAT_CHAIN_ID_HEX }]
  });
}
