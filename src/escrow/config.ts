import { isAddress, parseAbi, type Address } from 'viem'
import { arcTestnet } from 'viem/chains'
import type { QuestId } from '@/game/data'

/**
 * QuestPoolEscrow address (Arc Testnet).
 *
 * NOT DEPLOYED YET. Until a real address is set in `.env` as
 * `VITE_QUEST_POOL_ESCROW_ADDRESS`, the app runs in simulated mode.
 */
const raw = (import.meta.env.VITE_QUEST_POOL_ESCROW_ADDRESS)?.trim()

export const ESCROW_ADDRESS: Address | undefined = raw && isAddress(raw) ? raw : undefined
export const ESCROW_CHAIN_ID = arcTestnet.id

/** Quest ids used by the contract, in the same order as the game quests. */
export const QUEST_INDEX: Record<QuestId, number> = { checkin: 0, quiz: 1, battle: 2, triple: 3 }

export const escrowAbi = parseAbi([
  'function claim(uint8 questId)',
  'function fund(uint256 amount)',
  'function withdraw(address to, uint256 amount)',
  'function withdrawAll(address to)',
  'function pause()',
  'function unpause()',
  'function poolBalance() view returns (uint256)',
  'function rewardOf(uint8 questId) pure returns (uint256)',
  'function hasClaimedToday(address player, uint8 questId) view returns (bool)',
  'function claimedMaskToday(address player) view returns (uint8)',
  'function currentDay() view returns (uint256)',
  'function paused() view returns (bool)',
  'function owner() view returns (address)',
  'function usdc() view returns (address)',
  'event Claimed(address indexed player, uint8 indexed questId, uint256 amount, uint256 day)',
  'event Funded(address indexed funder, uint256 amount, uint256 newPoolBalance)',
  'event Withdrawn(address indexed to, uint256 amount, uint256 remainingPoolBalance)',
  'error AlreadyClaimed(address player, uint8 questId, uint256 day)',
  'error InsufficientPool(uint256 available, uint256 required)',
  'error UnknownQuest(uint8 questId)',
  'error EnforcedPause()',
])

/** Turns a wallet or RPC error into short, friendly text. Returns null for a plain user cancel. */
export function friendlyClaimError(err: unknown): string | null {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase()
  if (msg.includes('user rejected') || msg.includes('user denied') || msg.includes('rejected the request')) return null
  if (msg.includes('alreadyclaimed')) return 'Already claimed today. Đã nhận hôm nay rồi.'
  if (msg.includes('insufficientpool')) return 'The pool is out of funds. Quỹ thưởng đã hết.'
  if (msg.includes('enforcedpause') || msg.includes('paused')) return 'The pool is paused. Quỹ đang tạm dừng.'
  if (msg.includes('insufficient funds')) return 'Not enough gas. Fetch test USDC from the sidebar faucet.'
  if (msg.includes('chain') && msg.includes('mismatch')) return 'Wrong network. Switch to Arc Testnet.'
  return 'The claim did not go through. Please try again.'
}
