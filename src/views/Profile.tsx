import { ExternalLink, RotateCcw, Wallet } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { arcTestnet } from 'viem/chains'
import { useGame } from '@/game/store'
import { stamp, usd } from '@/game/format'
import { buildAddressExplorerUrl, buildTxExplorerUrl } from '@/onchain-facts'
import { CharacterArt } from '@/components/CharacterArt'
import { SectionTitle } from '@/components/ui'
import { useWalletUsdc } from '@/components/WalletChip'

export function Profile({ name }: { name: string }) {
  const { state, derived, dispatch } = useGame()
  const { character, level } = derived
  const wallet = useWalletUsdc()
  const stats = [
    { l: 'Level', v: String(level) },
    { l: 'Total XP', v: String(state.xp) },
    { l: 'Wins', v: String(state.wins) },
    { l: 'Losses', v: String(state.losses) },
    { l: 'Streak', v: `${state.streak}d` },
  ]
  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-16 pt-5 lg:grid-cols-[1fr_1.4fr]">
      <div className="grid content-start gap-5">
        <section className="card overflow-hidden" aria-label="Player profile">
          <div className="flex items-center gap-4 border-b-[3px] border-ink p-4" style={{ background: character?.soft }}>
            <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border-[3px] border-ink bg-white">
              {character && <CharacterArt id={character.id} className="mt-3 h-24 w-24" title={character.name} />}
            </div>
            <div className="min-w-0">
              <p className="label-caps">Player</p>
              <h2 className="num truncate font-display text-2xl font-bold" style={{ letterSpacing: '-0.02em' }}>{name}</h2>
              <p className="text-xs font-semibold text-ink/60">{character?.name} · Lv {level}</p>
            </div>
          </div>
          <dl className="grid grid-cols-5 gap-1 p-3 text-center">
            {stats.map((s) => (
              <div key={s.l} className="card-soft px-1 py-2">
                <dt className="label-caps !text-[9px]">{s.l}</dt>
                <dd className="num font-display text-base font-bold">{s.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="card p-4" aria-label="Wallet">
          <SectionTitle title="Wallet" vi="Ví" />
          {wallet.isConnected && wallet.address ? (
            <div className="grid gap-2 text-sm">
              <div className="card-soft p-3">
                <p className="label-caps">Address</p>
                <p className="num break-all font-semibold">{wallet.address}</p>
                <a className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline" href={buildAddressExplorerUrl(arcTestnet.id, wallet.address)} target="_blank" rel="noopener noreferrer">
                  View on explorer <ExternalLink size={12} />
                </a>
              </div>
              <div className="card-soft p-3">
                <p className="label-caps">Arc Testnet USDC (live, read-only)</p>
                <p className="num flex items-center gap-2 font-display text-2xl font-bold">
                  <TokenUSDC variant="branded" size={22} />
                  {wallet.loading ? 'Loading...' : wallet.failed ? 'Unavailable' : wallet.balance ?? '0.00'}
                </p>
              </div>
            </div>
          ) : (
            <div className="card-soft flex items-center gap-3 p-3 text-sm">
              <Wallet size={20} className="shrink-0" />
              <p className="text-pretty">Playing as a guest. Connect a wallet to tie this profile to your address and show your Arc Testnet USDC balance. No signature or transaction is ever requested in this preview.</p>
            </div>
          )}
          <button type="button" className="btn btn-white mt-3 w-full text-xs" onClick={() => dispatch({ type: 'reset' })}>
            <RotateCcw size={14} /> Reset demo progress
          </button>
        </section>
      </div>

      <div className="grid content-start gap-5">
        <section className="card p-4" aria-label="Reward history">
          <SectionTitle title="Reward history" vi="Lịch sử nhận thưởng" right={<span className="label-caps rounded-full border-2 border-ink/20 px-3 py-1">Simulated + onchain</span>} />
          {state.claimLog.length === 0 ? (
            <p className="card-soft p-4 text-sm text-ink/65">No claims yet. Complete a quest, then claim its USDC reward.</p>
          ) : (
            <ul className="grid gap-2">
              {state.claimLog.map((c) => (
                <li key={c.id} className="card-soft flex items-center justify-between gap-3 p-3">
                  <div>
                    <p className="font-display text-sm font-bold">{c.title}</p>
                    <p className="flex flex-wrap items-center gap-2 text-xs text-ink/60">
                      {stamp(c.ts)}
                      <span className={`label-caps rounded-full border-2 border-ink/20 px-2 py-0 ${c.source === 'onchain' ? 'bg-mint/50' : 'bg-white'}`}>{c.source === 'onchain' ? 'Onchain' : 'Simulated'}</span>
                      {c.tx && (
                        <a className="inline-flex items-center gap-1 font-bold underline" href={buildTxExplorerUrl(arcTestnet.id, c.tx)} target="_blank" rel="noopener noreferrer">
                          Tx <ExternalLink size={11} />
                        </a>
                      )}
                    </p>
                  </div>
                  <p className="num flex items-center gap-1 font-display text-sm font-bold text-[#157a4b]">
                    <TokenUSDC variant="branded" size={14} /> +{usd(c.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-4" aria-label="Quest history">
          <SectionTitle title="Quest history" vi="Lịch sử nhiệm vụ" />
          {state.questLog.length === 0 ? (
            <p className="card-soft p-4 text-sm text-ink/65">Nothing yet. Check in, take the quiz or win a battle.</p>
          ) : (
            <ul className="grid gap-2">
              {state.questLog.map((q) => (
                <li key={q.id} className="card-soft flex items-center justify-between gap-3 p-3">
                  <div>
                    <p className="font-display text-sm font-bold">{q.title}</p>
                    <p className="text-xs text-ink/60">{stamp(q.ts)}</p>
                  </div>
                  <p className="num rounded-full bg-sun/60 px-2.5 py-0.5 font-display text-xs font-bold">+{q.xp} XP</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
