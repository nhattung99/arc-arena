# Arc Arena

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

A mini adventure game on Arc Testnet. Pick one of six chibi SVG heroes, do daily quests (check-in, Arc/USDC quiz, turn-based battles), earn XP and testnet USDC rewards from a pre-funded Quest Pool (ArcTask Pay style escrow, real onchain with a wallet, simulated without one), and drive the game with an English/Vietnamese intent bar (ArcShift style).

Status: live on Arc Testnet. With a wallet connected, rewards and claims are real transactions against the deployed `QuestPoolEscrow`; without a wallet the game runs in simulated mode (browser localStorage, nothing is sent).

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Key Files

- `src/App.tsx` - Composition root, intent execution, navigation
- `src/game/` - data.ts (characters, monsters, quests, quiz), store.tsx (reducer + localStorage per wallet), battle.ts, intent.ts (EN/VI parser)
- `src/components/art/` - inline SVG characters and monsters; `CharacterArt.tsx` wraps them
- `src/views/` - Select, Arena, Quests, Quiz, Battle, Hero, Ranks, Profile
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## Share links

- Starter apps already ship `getShareBase`, `buildShareLink` and `installShareSync` in `src/lib/share.ts`; import them instead of rewriting them.
- Keep shareable state in the URL path or query, not in the `#fragment`.
- Never put a secret (private key, claim secret, seed phrase, session token, API key) in the URL path or query, encoded or not: every in-app path and query is mirrored to the visitor's studio.arc.io address bar and browser history and reaches servers. A bearer claim secret goes only in the `#fragment` appended to the share link (`` `${await buildShareLink('/claim')}#${secret}` ``) and is read from `location.hash` on load. A link to the app's own share URL shown inside the app must be copy-only or open in a new tab with `target="_blank" rel="noopener noreferrer"`.
- Build every link a user copies or sends with `buildShareLink()` from `src/lib/share.ts`.
- Keep the `installShareSync()` call in `src/main.tsx` when editing it; it keeps the Studio address bar in step with in-app navigation.
- Navigate inside the app with relative links.

## To Run

```bash
bun install
bun run dev
```

## Escrow contract (DEPLOYED, Arc Testnet)

- `QuestPoolEscrow`: `0xCE722663a67962B6c37539E9E7866520FcfdDEEC` (chain ID 5042002)
- Deploy tx: `0x11065a6faa4fd25710b9d01252e8a3842dd1252b657b8885a1ab84bc7985ab2e`
- Constructor: usdc `0x3600000000000000000000000000000000000000`, owner `0x4c562b4590A5c1E90Bd4aC0d5c229492358Db0eB` (the owner's own wallet, not the platform deployer)
- Source `contracts/QuestPoolEscrow.sol`, tests `contracts/test/QuestPoolEscrow.t.sol` (61 passing).
- Frontend: `src/escrow/` + `src/components/FundPool.tsx`. Address read from `VITE_QUEST_POOL_ESCROW_ADDRESS` (`.env`, gitignored; template in `.env.example`). Onchain mode = address set AND wallet connected; otherwise simulated.
- Pool funded: the owner funded the pool with 50 testnet USDC (verified onchain: poolBalance 50.00 USDC, allowance 0). Fund tx: `0x70df54e3dd64594f08390e33f14691684c14cf68e7d5ee9e6b0b2ccc2e8232c8` (https://explorer.testnet.arc.io/tx/0x70df54e3dd64594f08390e33f14691684c14cf68e7d5ee9e6b0b2ccc2e8232c8). The agent never signs transactions; the owner signs in their own wallet.
- Trust model: quest completion is not verified by the contract (frontend gating only); keep the pool small, use `pause()` if abused.
