import { formatUnitsFixed } from '@/onchain-money'
import { USDC_DECIMALS } from '@/onchain-facts'

/** Format a micro-USDC integer (6 decimals) with two fraction digits. */
export const usd = (micro: number): string => formatUnitsFixed(BigInt(Math.round(micro)), USDC_DECIMALS, 2)

export const shortAddress = (addr: string): string => `${addr.slice(0, 6)}...${addr.slice(-4)}`

export const timeAgo = (ts: number): string => {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export const stamp = (ts: number): string =>
  new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
