import { Flame, Home, Landmark, ScrollText, Shield, Swords, Trophy, UserRound } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { useGame } from '@/game/store'
import { usd } from '@/game/format'
import { CharacterArt } from './CharacterArt'
import { Bar } from './ui'
import { WalletChip } from './WalletChip'
import { SoundToggle } from './SoundToggle'
import { ModeBadge } from './EscrowBits'
import { useEscrow } from '@/escrow/EscrowProvider'
import { formatUnitsFixed } from '@/onchain-money'
import { USDC_DECIMALS } from '@/onchain-facts'

export type View = 'select' | 'arena' | 'quests' | 'quiz' | 'battle' | 'hero' | 'ranks' | 'profile'

export const NAV: { id: Exclude<View, 'select' | 'quiz'>; label: string; vi: string; icon: typeof Home }[] = [
  { id: 'arena', label: 'Arena', vi: 'Đấu trường', icon: Home },
  { id: 'quests', label: 'Quests', vi: 'Nhiệm vụ', icon: ScrollText },
  { id: 'battle', label: 'Battle', vi: 'Chiến đấu', icon: Swords },
  { id: 'hero', label: 'Hero', vi: 'Nhân vật', icon: Shield },
  { id: 'ranks', label: 'Ranks', vi: 'Xếp hạng', icon: Trophy },
  { id: 'profile', label: 'Profile', vi: 'Hồ sơ', icon: UserRound },
]

export function Header() {
  const { state } = useGame()
  const escrow = useEscrow()
  const onchain = escrow.mode === 'onchain'
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-4">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-2xl border-[3px] border-ink bg-sun" style={{ boxShadow: '0 3px 0 #1b2552' }}>
          <Swords size={22} />
        </div>
        <div className="leading-tight">
          <h1 className="font-display text-xl font-bold text-ink" style={{ letterSpacing: '-0.03em' }}>Arc Arena</h1>
          <p className="text-[11px] font-semibold text-ink/60">Arc Testnet · {onchain ? 'onchain rewards' : 'rewards simulated'}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="hidden items-center gap-1.5 rounded-2xl border-[3px] border-ink bg-white px-3 py-2 sm:flex" title={onchain ? 'Quest Pool (onchain escrow)' : 'Quest Pool (simulated escrow, not onchain)'}>
          <Landmark size={16} />
          <span className="label-caps">Quest Pool</span>
          <span className="num font-display text-sm font-bold">
            {onchain ? (escrow.pool === undefined ? '...' : formatUnitsFixed(escrow.pool, USDC_DECIMALS, 2)) : usd(state.pool)}
          </span>
          <TokenUSDC variant="branded" size={16} />
          <ModeBadge className="!px-2" />
        </div>
        <SoundToggle />
        <WalletChip />
      </div>
    </header>
  )
}

export function TabBar({ view, go, claimable }: { view: View; go: (v: View) => void; claimable: number }) {
  const active = view === 'quiz' ? 'quests' : view
  return (
    <nav className="sticky top-0 z-30 mx-auto mt-3 max-w-6xl px-4" aria-label="Main">
      <div className="no-scrollbar flex gap-2 overflow-x-auto rounded-3xl border-[3px] border-ink bg-white/90 p-1.5 backdrop-blur" style={{ boxShadow: '0 4px 0 #1b2552' }}>
        {NAV.map((n) => {
          const on = active === n.id
          const Icon = n.icon
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => go(n.id)}
              aria-current={on ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-3 font-display text-sm font-bold transition ${on ? 'bg-sun text-ink' : 'text-ink/70 hover:bg-ink/5'}`}
            >
              <Icon size={18} />
              <span className="hidden min-[420px]:inline">{n.label}</span>
              {n.id === 'quests' && claimable > 0 && (
                <span className="num absolute -right-0.5 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-coral px-1 text-[10px] font-bold text-white">{claimable}</span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export function HudStrip({ name }: { name: string }) {
  const { state, derived } = useGame()
  const { character, level, progress } = derived
  if (!character) return null
  const maxed = progress.pct >= 1 && level >= 10
  return (
    <section className="card mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3" aria-label="Player HUD">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-[3px] border-ink" style={{ background: character.soft }}>
          <CharacterArt id={character.id} className="mt-2 h-[72px] w-[72px]" title={character.name} />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate font-display text-lg font-bold">{name}</p>
          <p className="text-xs font-semibold text-ink/60">{character.name} · {character.role}</p>
        </div>
      </div>
      <div className="grid min-w-[200px] flex-1 gap-1">
        <div className="flex items-center gap-2">
          <span className="num rounded-full border-2 border-ink bg-grape px-2.5 py-0.5 font-display text-xs font-bold text-white">Lv {level}</span>
          <div className="flex-1">
            <Bar value={progress.into} max={progress.need} color="linear-gradient(90deg,#ffd25e,#ff9f5a)" height={14} text={maxed ? 'MAX' : `${progress.into}/${progress.need} XP`} />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="chip !border-ink/30" title="Claimed rewards (simulated)">
          <TokenUSDC variant="branded" size={16} />
          <span className="num">{usd(state.rewards)}</span>
          <span className="text-ink/50">earned</span>
        </div>
        <div className="chip !border-ink/30" title="Check-in streak">
          <Flame size={14} className="text-coral" />
          <span className="num">{state.streak}d</span>
        </div>
      </div>
    </section>
  )
}
