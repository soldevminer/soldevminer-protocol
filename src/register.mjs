// One record per external fact. state: 'stated' | 'absent' | 'unconfirmed'.
// Only 'stated' records become links, copy targets or fetch keys.
export default {
  name: { state: 'stated', value: 'Solana Devnet Miner' },
  domain: { state: 'stated', value: 'solanadevnetminer.xyz' },
  chain: { state: 'stated', value: 'Solana mainnet' },
  rpc: { state: 'stated', url: 'https://solana-rpc.publicnode.com' },
  ca: { state: 'absent', value: null },
  x: { state: 'absent', url: null },
  github: { state: 'absent', url: null },
  market: {
    state: 'stated',
    boosts: 'https://api.dexscreener.com/token-boosts/top/v1',
    token: 'https://api.dexscreener.com/tokens/v1/solana/',
    own: 'https://api.dexscreener.com/latest/dex/tokens/',
    pump: 'https://frontend-api.pump.fun/coins/',
  },
};
