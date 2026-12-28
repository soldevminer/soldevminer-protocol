# Solana Devnet Miner

**A pixel mining rig in your browser, with a live Solana token board.**

[![Live site](https://img.shields.io/badge/live-solanadevnetminer.xyz-4531b4)](https://solanadevnetminer.xyz)

**Chain:** Solana (mainnet)
**Contract address:** `TBA`

## Overview

Solana Devnet Miner is a static website built around a lavender pixel rig. The console runs a practice hashing puzzle on your own device, and the Market Board follows boosted Solana tokens.

Hashing is local only: nothing is submitted on chain and no reward accrues. Wallet connection, burning, collectibles and payouts are planned and shown as inactive.

## Features

- Browser hashing rig with adjustable worker count
- Market Board and ticker fed by DexScreener, refreshed every minute
- Own-token row and contract address slot, both gated on a single register record
- Chain pulse figures read from a public Solana RPC endpoint
- Motion that switches off under `prefers-reduced-motion`
- No runtime dependencies and no package installs

## Develop

```
npm run build     # writes dist/ and runs the release gates
npm run preview   # serves dist/ on http://localhost:4391
```

External facts live in `src/register.mjs`. Each record is `stated`, `absent` or `unconfirmed`; only `stated` records turn into links or fetches.

Deploy the `dist/` folder.

## Links

- Website: https://solanadevnetminer.xyz
- X: not yet announced
- GitHub: not yet announced
- [Whitepaper](docs/whitepaper.md)

## License

MIT
