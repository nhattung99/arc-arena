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

export function isUserRejection(err: unknown): boolean {
  const e = err as { code?: number; cause?: { code?: number }; message?: string } | undefined
  const msg = (e?.message ?? '').toLowerCase()
  return e?.code === 4001 || e?.cause?.code === 4001 || msg.includes('user rejected') || msg.includes('user denied') || msg.includes('rejected the request')
}

/**
 * Describes a wallet or RPC failure: a short bilingual headline plus the real error text
 * from the wallet or contract, so a failure is never hidden behind a generic message.
 * Returns null for a plain user cancel.
 */
export function describeWalletError(err: unknown): string | null {
  if (isUserRejection(err)) return null
  const e = err as { name?: string; shortMessage?: string; message?: string; details?: string; code?: number; cause?: { message?: string } } | undefined
  const raw = `${e?.shortMessage ?? ''} ${e?.details ?? ''} ${e?.cause?.message ?? ''} ${e?.message ?? ''}`.toLowerCase()

  let title = 'The wallet request failed. Yêu cầu ví thất bại.'
  if (raw.includes('alreadyclaimed')) title = 'Already claimed today. Đã nhận hôm nay rồi.'
  else if (raw.includes('insufficientpool')) title = 'The pool is out of funds. Quỹ thưởng đã hết.'
  else if (raw.includes('enforcedpause')) title = 'The pool is paused. Quỹ đang tạm dừng.'
  else if (raw.includes('chain') && (raw.includes('mismatch') || raw.includes('does not match'))) title = 'Wallet is on another network. Ví đang ở mạng khác.'
  else if (raw.includes('insufficient funds') || raw.includes('exceeds balance')) title = 'Not enough USDC for gas. Không đủ USDC trả phí.'
  else if (raw.includes('reconnecting') || raw.includes('not connected')) title = 'Wallet is not ready. Reconnect it and retry. Ví chưa sẵn sàng, hãy kết nối lại.'
  else if (raw.includes('not been authorized') || raw.includes('unauthorized')) title = 'The wallet has not authorized this site. Open the wallet and connect this site. Ví chưa cấp quyền cho trang này.'

  const detail = [e?.name, e?.shortMessage ?? e?.message, e?.code !== undefined ? `code ${e.code}` : '']
    .filter(Boolean)
    .join(': ')
    .replace(/\s+/g, ' ')
    .slice(0, 320)
  console.error('[arc-arena] wallet request failed', err)
  return detail ? `${title} Details: ${detail}` : title
}
