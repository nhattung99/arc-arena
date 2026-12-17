# Arc Arena

A mini adventure game on Arc Testnet. Pick a chibi hero, do daily quests (check-in, an Arc and USDC quiz, turn-based monster battles), earn XP and claim testnet USDC rewards from a Quest Pool.

Live demo: https://arc-arena-gamma.vercel.app/ (primary) - Mirror: https://arc-arena-game.netlify.app

> **Rewards are real testnet USDC when a wallet is connected.** The escrow contract is deployed on Arc Testnet. With a wallet connected, the Quest Pool shows the real onchain balance and each claim is a real transaction. Without a wallet, the game stays in simulated mode and nothing is sent. Only testnet USDC is involved, which has no real value.
>
> The pool has been funded by the owner with **50 testnet USDC** ([fund transaction](https://explorer.testnet.arc.io/tx/0x70df54e3dd64594f08390e33f14691684c14cf68e7d5ee9e6b0b2ccc2e8232c8)).

Built with [Arc Studio](https://studio.arc.io)

## Features

- Six animated SVG heroes: Panda Knight, Fox Mage, Mini Robot, Baby Dragon, Ninja Cat, Wise Owl
- Daily quests, a quiz with explanations, and turn-based battles (attack, skill, ultimate, heal, defend)
- Levels, stat growth, upgrade points and unlockable ultimate skills
- Command bar that understands English and Vietnamese (for example "battle a monster" or "đánh quái")
- Leaderboard, player profile, quest and reward history
- Original WebAudio music and sound effects (no audio files), with a Sound On/Off toggle in the header that remembers your choice
- Wallet connect with a read-only Arc Testnet USDC balance
- Onchain mode: with a wallet connected, quest rewards are claimed from the real escrow pool on Arc Testnet. Without a wallet, the game stays in simulated mode
- Owner-only Fund pool panel (approve, then fund) shown when the connected wallet is the pool owner

## Tech stack

React, Vite, TypeScript, Tailwind CSS, wagmi, viem, ConnectKit.

## Development

Prerequisites: [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Other scripts: `bun run check` (lint and typecheck).

## Smart contract

`QuestPoolEscrow` on **Arc Testnet** (chain ID 5042002):

- Address: `0xCE722663a67962B6c37539E9E7866520FcfdDEEC` ([explorer](https://explorer.testnet.arc.io/address/0xCE722663a67962B6c37539E9E7866520FcfdDEEC))
- Reward token: Arc Testnet USDC (`0x3600000000000000000000000000000000000000`, 6 decimals)
- Owner: `0x4c562b4590A5c1E90Bd4aC0d5c229492358Db0eB`

The owner funds the pool, players claim a fixed reward per quest once per UTC day (check-in 0.05, quiz 0.10, monster hunt 0.15, triple victory 0.20 USDC), and the owner can pause or withdraw. Quest completion is checked by the app, not by the contract, so keep the pool small. Source: `contracts/QuestPoolEscrow.sol`. Tests: `bun run contracts:test` (requires [Foundry](https://book.getfoundry.sh)).
