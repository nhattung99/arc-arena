import { ArrowRight, Coins, Landmark, ShieldCheck } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { QUESTS, QUEST_POOL_START, type QuestId } from '@/game/data'
import { useGame } from '@/game/store'
import { usd } from '@/game/format'
import { QuestRow } from '@/components/QuestRow'
import { Bar, SectionTitle } from '@/components/ui'

export function Quests({ onQuest }: { onQuest: (id: QuestId) => void }) {
  const { state, dispatch } = useGame()
  const claimable = QUESTS.filter((q) => state.quests[q.id].status === 'claimable')
  const claimableTotal = claimable.reduce((sum, q) => sum + q.reward, 0)
  const steps = [
    { n: '1', t: 'Pool is funded', d: 'The quest pool holds USDC up front.' },
    { n: '2', t: 'Complete a quest', d: 'Finish it and the reward becomes claimable.' },
    { n: '3', t: 'Claim', d: 'Claim moves it to your reward balance.' },
  ]
  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-16 pt-5 lg:grid-cols-[1.4fr_1fr]">
      <section className="card p-4 sm:p-5" aria-label="Quest board">
        <SectionTitle title="Daily quests" vi="Điểm danh hằng ngày" right={<span className="label-caps rounded-full border-2 border-ink/20 px-3 py-1">Resets daily</span>} />
        <ul className="grid gap-2.5">
          {QUESTS.map((q) => (
            <QuestRow key={q.id} def={q} onAction={onQuest} />
          ))}
        </ul>
      </section>

      <aside className="grid content-start gap-5">
        <section className="card overflow-hidden" aria-label="Quest pool escrow">
          <div className="flex items-center justify-between border-b-[3px] border-ink bg-sun px-4 py-2">
            <span className="flex items-center gap-2 font-display text-sm font-bold"><Landmark size={16} /> Quest Pool</span>
            <span className="label-caps rounded-full border-2 border-ink bg-white px-2.5 py-0.5 !text-ink">Simulated</span>
          </div>
          <div className="grid gap-3 p-4">
            <div>
              <p className="label-caps">Pre-funded escrow balance</p>
              <p className="num flex items-center gap-2 font-display text-4xl font-bold" style={{ letterSpacing: '-0.03em' }}>
                <TokenUSDC variant="branded" size={30} />
                {usd(state.pool)}
              </p>
            </div>
            <Bar value={state.pool} max={QUEST_POOL_START} color="linear-gradient(90deg,#5fe3a1,#7cc8ff)" label="Pool remaining" text={`${usd(state.pool)} / ${usd(QUEST_POOL_START)}`} />
            <div className="grid grid-cols-2 gap-2">
              <div className="card-soft p-3">
                <p className="label-caps">Claimable</p>
                <p className="num font-display text-xl font-bold">{usd(claimableTotal)}</p>
              </div>
              <div className="card-soft p-3">
                <p className="label-caps">Reward balance</p>
                <p className="num font-display text-xl font-bold">{usd(state.rewards)}</p>
              </div>
            </div>
            <button type="button" className="btn btn-mint shine min-h-[52px] text-base" disabled={claimable.length === 0} onClick={() => dispatch({ type: 'claimAll' })}>
              <Coins size={18} />
              {claimable.length ? `Claim all (${claimable.length}) · Nhận thưởng` : 'Nothing to claim yet'}
            </button>
            <p className="flex items-start gap-2 text-xs text-ink/65 text-pretty">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" />
              Preview only: the pool, claims and balances are simulated in this browser. No contract is deployed and no wallet signature or transaction is requested.
            </p>
          </div>
        </section>

        <section className="card p-4" aria-label="How rewards work">
          <SectionTitle title="How rewards flow" vi="Cách nhận thưởng" />
          <ol className="grid gap-2">
            {steps.map((s, i) => (
              <li key={s.n} className="card-soft flex items-center gap-3 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sky font-display text-sm font-bold">{s.n}</span>
                <div className="flex-1">
                  <p className="font-display text-sm font-bold">{s.t}</p>
                  <p className="text-xs text-ink/65">{s.d}</p>
                </div>
                {i < steps.length - 1 && <ArrowRight size={14} className="text-ink/40" />}
              </li>
            ))}
          </ol>
        </section>
      </aside>
    </div>
  )
}
