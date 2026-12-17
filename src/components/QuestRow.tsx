import { Check, Coins, Gift, Star } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import type { QuestDef, QuestId } from '@/game/data'
import { useGame } from '@/game/store'
import { usd } from '@/game/format'

const ACTION_LABEL: Record<QuestId, string> = {
  checkin: 'Check in',
  quiz: 'Start quiz',
  battle: 'Go fight',
  triple: 'Go fight',
}

export function QuestRow({ def, onAction }: { def: QuestDef; onAction: (id: QuestId) => void }) {
  const { state, dispatch } = useGame()
  const q = state.quests[def.id]
  return (
    <li className="card-soft flex flex-wrap items-center gap-3 p-3">
      <div
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-ink"
        style={{ background: q.status === 'claimed' ? '#bff5da' : q.status === 'claimable' ? '#ffd25e' : '#fff' }}
      >
        {q.status === 'claimed' ? <Check size={20} /> : q.status === 'claimable' ? <Gift size={20} className="anim-wiggle" /> : <Star size={20} />}
      </div>
      <div className="min-w-[150px] flex-1">
        <p className="font-display text-sm font-bold leading-tight">{def.title}</p>
        <p className="text-[11px] font-semibold text-ink/55">{def.titleVi}</p>
        <p className="mt-0.5 text-xs text-ink/70 text-pretty">{def.desc}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="num rounded-full bg-sun/50 px-2 py-0.5">+{def.xp} XP</span>
          <span className="num flex items-center gap-1 rounded-full bg-mint/40 px-2 py-0.5">
            <TokenUSDC variant="branded" size={12} />
            {usd(def.reward)} USDC
          </span>
          {def.goal > 1 && <span className="num text-ink/60">{q.progress}/{def.goal}</span>}
        </p>
      </div>
      {q.status === 'open' && (
        <button type="button" className="btn btn-sky !min-h-[44px]" onClick={() => onAction(def.id)}>
          {ACTION_LABEL[def.id]}
        </button>
      )}
      {q.status === 'claimable' && (
        <button type="button" className="btn btn-mint shine" onClick={() => dispatch({ type: 'claim', questId: def.id })}>
          <Coins size={16} />
          Claim · Nhận thưởng
        </button>
      )}
      {q.status === 'claimed' && <span className="label-caps rounded-full border-2 border-ink/20 px-3 py-1.5">Claimed</span>}
    </li>
  )
}
