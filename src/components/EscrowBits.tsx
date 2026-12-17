import { Check, Coins, Loader2, Network, PauseCircle, Wallet } from 'lucide-react'
import { QUESTS, type QuestId } from '@/game/data'
import { useGame } from '@/game/store'
import { useEscrow } from '@/escrow/EscrowProvider'

export function ModeBadge({ className = '' }: { className?: string }) {
  const { mode, reason } = useEscrow()
  const onchain = mode === 'onchain'
  return (
    <span
      className={`label-caps inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-0.5 !text-ink ${onchain ? 'bg-mint' : 'bg-white'} ${className}`}
      title={onchain ? 'Claims are real transactions on Arc Testnet' : reason === 'no-wallet' ? 'Connect a wallet to claim onchain' : 'The escrow contract is not deployed yet'}
    >
      <span className={`h-2 w-2 rounded-full ${onchain ? 'bg-[#157a4b]' : 'bg-sun'} border border-ink`} />
      {onchain ? 'Onchain · Arc Testnet' : 'Simulated'}
    </span>
  )
}

/** Claim button for a quest. Simulated in-browser, or a real contract call in onchain mode. */
export function ClaimButton({ questId }: { questId: QuestId }) {
  const { dispatch } = useGame()
  const e = useEscrow()
  const def = QUESTS.find((q) => q.id === questId)!

  if (e.mode === 'simulated') {
    return (
      <button type="button" className="btn btn-mint shine" onClick={() => dispatch({ type: 'claim', questId })}>
        <Coins size={16} />
        Claim · Nhận thưởng
      </button>
    )
  }

  if (e.wrongNetwork) {
    return (
      <button type="button" className="btn btn-sun" disabled={e.switching} onClick={e.switchNetwork}>
        <Network size={16} />
        {e.switching ? 'Switching...' : 'Switch to Arc Testnet'}
      </button>
    )
  }
  if (e.pending?.questId === questId) {
    return (
      <button type="button" className="btn btn-mint" disabled>
        <Loader2 size={16} className="animate-spin" />
        {e.pending.step === 'signing' ? 'Confirm in wallet...' : 'Confirming...'}
      </button>
    )
  }
  if (e.claimedToday(questId)) {
    return (
      <button type="button" className="btn btn-white" disabled>
        <Check size={16} />
        Claimed today · Đã nhận
      </button>
    )
  }
  if (e.paused) {
    return (
      <button type="button" className="btn btn-white" disabled>
        <PauseCircle size={16} />
        Pool paused · Tạm dừng
      </button>
    )
  }
  if (e.pool !== undefined && e.pool < BigInt(def.reward)) {
    return (
      <button type="button" className="btn btn-white" disabled>
        <Wallet size={16} />
        Pool empty · Hết quỹ
      </button>
    )
  }
  return (
    <button type="button" className="btn btn-mint shine" disabled={Boolean(e.pending)} onClick={() => e.claim(questId)}>
      <Coins size={16} />
      Claim onchain · Nhận thưởng
    </button>
  )
}
