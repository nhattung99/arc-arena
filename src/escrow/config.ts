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

/** Walks an error and its causes and returns the first numeric EIP-1193 / JSON-RPC code found. */
export function errorCode(err: unknown): number | undefined {
  let cur: unknown = err
  for (let i = 0; i < 6 && cur && typeof cur === 'object'; i += 1) {
    const e = cur as { code?: unknown; cause?: unknown; data?: { originalError?: { code?: unknown } } }
    if (typeof e.code === 'number') return e.code
    const inner = e.data?.originalError?.code
    if (typeof inner === 'number') return inner
    cur = e.cause
  }
  return undefined
}

export function isUserRejection(err: unknown): boolean {
  const e = err as { message?: string } | undefined
  const msg = (e?.message ?? '').toLowerCase()
  return errorCode(err) === 4001 || msg.includes('user rejected') || msg.includes('user denied') || msg.includes('rejected the request')
}

interface ErrLike {
  name?: string
  shortMessage?: string
  message?: string
  details?: string
  cause?: unknown
}

/**
 * Describes a wallet or RPC failure: a short bilingual headline plus the real error text
 * (outer error, root cause, and JSON-RPC code) so a failure is never hidden behind a generic message.
 * Returns null for a plain user cancel.
 */
export function describeWalletError(err: unknown): string | null {
  if (isUserRejection(err)) return null
  const chain: ErrLike[] = []
  for (let cur: unknown = err, i = 0; cur && typeof cur === 'object' && i < 6; i += 1) {
    chain.push(cur)
    cur = (cur as ErrLike).cause
  }
  const top = chain[0]
  const root = chain[chain.length - 1]
  const code = errorCode(err)
  const raw = chain.map((e) => `${e.shortMessage ?? ''} ${e.details ?? ''} ${e.message ?? ''}`).join(' ').toLowerCase()

  let title = 'The wallet request failed. Yêu cầu ví thất bại.'
  if (code === -32002 || raw.includes('requested resource not available') || raw.includes('already pending')) {
    title = 'Your wallet already has a request open. Open the wallet extension, approve or reject it, then try again. Ví đang có yêu cầu chờ xử lý, hãy mở ví để xác nhận hoặc từ chối rồi thử lại.'
  } else if (code === 4902 || raw.includes('unrecognized chain') || raw.includes('not been added')) {
    title = 'Arc Testnet is not in your wallet yet. Use "Add Arc Testnet to wallet". Ví chưa có mạng Arc Testnet.'
  } else if (code === -32601 || raw.includes('method not found') || raw.includes('not supported')) {
    title = 'This wallet does not support the request. Try MetaMask or another EVM wallet. Ví không hỗ trợ yêu cầu này.'
  } else if (raw.includes('alreadyclaimed')) title = 'Already claimed today. Đã nhận hôm nay rồi.'
  else if (raw.includes('insufficientpool')) title = 'The pool is out of funds. Quỹ thưởng đã hết.'
  else if (raw.includes('enforcedpause')) title = 'The pool is paused. Quỹ đang tạm dừng.'
  else if (raw.includes('chain') && (raw.includes('mismatch') || raw.includes('does not match'))) title = 'Wallet is on another network. Ví đang ở mạng khác.'
  else if (raw.includes('insufficient funds') || raw.includes('exceeds balance')) title = 'Not enough USDC for gas. Không đủ USDC trả phí.'
  else if (raw.includes('reconnecting') || raw.includes('not connected')) title = 'Wallet is not ready. Reconnect it and retry. Ví chưa sẵn sàng, hãy kết nối lại.'
  else if (raw.includes('not been authorized') || raw.includes('unauthorized')) title = 'The wallet has not authorized this site. Open the wallet and connect this site. Ví chưa cấp quyền cho trang này.'

  const outer = `${top?.name ?? 'Error'}: ${top?.shortMessage ?? top?.message ?? 'unknown'}`
  const inner = root && root !== top ? ` | ${root.name ?? 'cause'}: ${root.shortMessage ?? root.message ?? ''}` : ''
  const detail = `${outer}${inner}${code !== undefined ? ` | code ${code}` : ''}`.replace(/\s+/g, ' ').slice(0, 420)
  console.error('[arc-arena] wallet request failed', err)
  return `${title} Details: ${detail}`
}
