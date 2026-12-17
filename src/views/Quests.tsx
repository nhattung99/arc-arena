import { ArrowRight, Coins, ExternalLink, Landmark, Network, PauseCircle, ShieldCheck, Wallet } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { QUESTS, QUEST_POOL_START, type QuestId } from '@/game/data'
import { useGame } from '@/game/store'
import { shortAddress, usd } from '@/game/format'
import { USDC_DECIMALS, buildAddressExplorerUrl } from '@/onchain-facts'
import { formatUnitsFixed } from '@/onchain-money'
import { ESCROW_CHAIN_ID } from '@/escrow/config'
import { useEscrow } from '@/escrow/EscrowProvider'
import { AddChainButton, ModeBadge } from '@/components/EscrowBits'
import { FundPool } from '@/components/FundPool'
import { QuestRow } from '@/components/QuestRow'
import { Bar, SectionTitle } from '@/components/ui'

export function Quests({ onQuest }: { onQuest: (id: QuestId) => void }) {
  const { state, dispatch } = useGame()
  const escrow = useEscrow()
  const onchain = escrow.mode === 'onchain'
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
            <ModeBadge />
          </div>
          <div className="grid gap-3 p-4">
            {onchain ? (
              <div>
                <p className="label-caps">Escrow pool balance (onchain)</p>
                <p className="num flex items-center gap-2 font-display text-4xl font-bold" style={{ letterSpacing: '-0.03em' }}>
                  <TokenUSDC variant="branded" size={30} />
                  {escrow.poolLoading ? '...' : escrow.poolFailed || escrow.pool === undefined ? 'Unavailable' : formatUnitsFixed(escrow.pool, USDC_DECIMALS, 2)}
                </p>
                {escrow.contract && (
                  <a className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline" href={buildAddressExplorerUrl(ESCROW_CHAIN_ID, escrow.contract)} target="_blank" rel="noopener noreferrer">
                    Contract {shortAddress(escrow.contract)} <ExternalLink size={12} />
                  </a>
                )}
              </div>
            ) : (
              <>
                <div>
                  <p className="label-caps">Pre-funded escrow balance (simulated)</p>
                  <p className="num flex items-center gap-2 font-display text-4xl font-bold" style={{ letterSpacing: '-0.03em' }}>
                    <TokenUSDC variant="branded" size={30} />
                    {usd(state.pool)}
                  </p>
                </div>
                <Bar value={state.pool} max={QUEST_POOL_START} color="linear-gradient(90deg,#5fe3a1,#7cc8ff)" label="Pool remaining" text={`${usd(state.pool)} / ${usd(QUEST_POOL_START)}`} />
              </>
            )}

            {escrow.configured && !onchain && (
              <p className="card-soft flex items-center gap-2 p-2.5 text-xs font-semibold">
                <Wallet size={14} className="shrink-0" />
                <span className="num">
                  Onchain pool: {escrow.pool === undefined ? '...' : `${formatUnitsFixed(escrow.pool, USDC_DECIMALS, 2)} USDC`}. Connect a wallet to claim for real. Kết nối ví để nhận thưởng thật.
                </span>
              </p>
            )}
            {!escrow.configured && (
              <p className="card-soft p-2.5 text-xs font-semibold text-pretty">The escrow contract is not deployed yet, so you are playing in simulated mode.</p>
            )}
            {onchain && escrow.wrongNetwork && (
              <div className="rounded-xl border-2 border-ink bg-sun/40 p-3 text-xs font-semibold">
                Your wallet is on the wrong network. Switch to Arc Testnet to claim.
                <button type="button" className="btn btn-sun mt-2 w-full" disabled={escrow.switching} onClick={escrow.switchNetwork}>
                  <Network size={16} /> {escrow.switching ? 'Switching...' : 'Switch to Arc Testnet'}
                </button>
              </div>
            )}
            {onchain && escrow.paused && (
              <p className="flex items-center gap-2 rounded-xl border-2 border-ink bg-coral/20 p-3 text-xs font-bold">
                <PauseCircle size={16} className="shrink-0" /> The pool is paused by its owner. Claims are blocked for now. Quỹ đang tạm dừng.
              </p>
            )}
            {onchain && !escrow.paused && escrow.pool !== undefined && escrow.pool < BigInt(QUESTS[0].reward) && (
              <p className="rounded-xl border-2 border-ink bg-sun/40 p-3 text-xs font-bold">The pool is almost empty, so some claims may fail until it is refilled. Quỹ sắp hết.</p>
            )}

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

            {onchain ? (
              <p className="text-xs font-semibold text-ink/70 text-pretty">Claim each quest from the board. Every claim is one wallet transaction on Arc Testnet (gas is paid in USDC).</p>
            ) : (
              <button type="button" className="btn btn-mint shine min-h-[52px] text-base" disabled={claimable.length === 0} onClick={() => dispatch({ type: 'claimAll' })}>
                <Coins size={18} />
                {claimable.length ? `Claim all (${claimable.length}) · Nhận thưởng` : 'Nothing to claim yet'}
              </button>
            )}
            {onchain && !escrow.isOwner && <AddChainButton />}
            {escrow.error && (
              <p role="alert" className="rounded-xl border-2 border-ink bg-coral/20 p-3 text-xs font-bold text-pretty">{escrow.error}</p>
            )}
            <p className="flex items-start gap-2 text-xs text-ink/65 text-pretty">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" />
              {onchain
                ? 'Onchain mode: claims are real USDC transfers on Arc Testnet. Quest completion is checked by the app, not by the contract.'
                : 'Simulated mode: the pool, claims and balances live in this browser. No wallet signature or transaction is requested.'}
            </p>
          </div>
        </section>

        {onchain && <FundPool />}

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
