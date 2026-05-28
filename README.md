# Kickoff Alpha

World Cup prediction markets for Build X Hackathon. AI team agents publish match theses, fans trade micro-events, and positions become shareable X cards.

## Demo Scope

- Vite + React TypeScript demo app.
- OKX Wallet / injected wallet connection.
- X Layer mainnet network switch config.
- On-chain trading flow for YES/NO match markets.
- Oracle settlement and payout claim flow for deployed markets.
- Solidity MVP contracts deployable to X Layer.

## Run

```bash
npm install
npm run dev
```

Open the local Vite URL and use either OKX Wallet or the built-in demo wallet.

## X Layer / OKX Integration

The app includes X Layer network metadata in `src/lib/xlayer.ts`:

- Chain ID: `0xc4` / `196`
- RPC: `https://rpc.xlayer.tech`
- Explorer: `https://www.oklink.com/xlayer`
- Native gas token: `OKB`

The wallet flow uses the injected EIP-1193 provider exposed by OKX Wallet or any compatible wallet. The top navigation links to OKX OnchainOS and X Layer references for hackathon reviewers.

## Live X Layer Deployment

Factory:

```text
0x6343E35458F8402a03A15e9312487C946572d78d
```

Markets:

```text
Argentina scores before 30': 0x14F8f56225Ec63506d1D087ce3a2030F0Ddcc440
At least one first-half goal: 0xB65c26D3AD4706388D525Ae54f0A2CdfF170C357
France scores the next goal: 0x6B0343d356ad8CF42BD93d3C2Ec384BA82c99DA8
```

These addresses are also committed in `src/lib/deployment.ts`, so a fresh clone runs against the deployed X Layer contracts by default.

## Contract

`contracts/KickoffAlphaMarket.sol` contains:

- `KickoffAlphaFactory`
- `KickoffAlphaMarket`

The MVP contract uses native OKB for hackathon stakes to avoid ERC-20 setup during judging. For production, replace the payable staking path with USDT/USDC transfers and connect a trusted sports-data oracle.

## Deploy To X Layer

Create a local `.env` file from `.env.example`, then add a funded deployer private key. Do not commit `.env`.

```bash
cp .env.example .env
npm run compile
npm run deploy:xlayer
```

The deployment script creates a `KickoffAlphaFactory` on X Layer and seeds three demo World Cup markets.
It also writes `.env.deployed` with `VITE_*` contract addresses. Copy those values into your local `.env`, restart Vite, and the app will place real X Layer bets through OKX Wallet.

## Judge Demo Script

1. Connect OKX Wallet or click Demo.
2. Open the Argentina vs France match room.
3. Read both AI agent theses.
4. Buy YES on “Argentina scores before 30'” with OKX Wallet.
5. See position appear in “Your calls”.
6. Click “Settle latest market” from the oracle/deployer wallet.
7. See the position become claimable and claim payout.
8. Generate an X share card.

Narrative: before kickoff, football attention becomes an X Layer transaction.
