# Arc Arena

A mini adventure game on Arc Testnet. Pick a chibi hero, do daily quests (check-in, an Arc and USDC quiz, turn-based monster battles), earn XP and claim testnet USDC rewards from a Quest Pool.

Live demo: https://arc-arena-game.netlify.app

> **Simulated rewards.** The Quest Pool (escrow), quest rewards and claims are simulated in your browser and are **not onchain yet**. No contract is deployed, no wallet signature or transaction is requested, and no gas is spent. Connecting a wallet only reads your Arc Testnet USDC balance.

Built with [Arc Studio](https://studio.arc.io)

## Features

- Six animated SVG heroes: Panda Knight, Fox Mage, Mini Robot, Baby Dragon, Ninja Cat, Wise Owl
- Daily quests, a quiz with explanations, and turn-based battles (attack, skill, ultimate, heal, defend)
- Levels, stat growth, upgrade points and unlockable ultimate skills
- Command bar that understands English and Vietnamese (for example "battle a monster" or "đánh quái")
- Leaderboard, player profile, quest and reward history
- Wallet connect with a read-only Arc Testnet USDC balance

## Tech stack

React, Vite, TypeScript, Tailwind CSS, wagmi, viem, ConnectKit.

## Development

Prerequisites: [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Other scripts: `bun run check` (lint and typecheck).

## Environment variables

None.
