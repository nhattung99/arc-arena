import { Crown } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { RIVALS, levelFromXp, type CharId } from '@/game/data'
import { useGame } from '@/game/store'
import { usd } from '@/game/format'
import { getCharacter } from '@/game/data'
import { CharacterArt } from '@/components/CharacterArt'
import { SectionTitle } from '@/components/ui'

interface Row {
  name: string
  char: CharId
  xp: number
  earned: number
  me: boolean
}

export function Ranks({ name }: { name: string }) {
  const { state, derived } = useGame()
  const rows: Row[] = [
    ...RIVALS.map((r) => ({ ...r, me: false })),
    ...(derived.character ? [{ name, char: derived.character.id, xp: state.xp, earned: state.rewards, me: true }] : []),
  ].sort((a, b) => b.xp - a.xp)
  const myRank = rows.findIndex((r) => r.me) + 1

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-5">
      <section className="card p-4 sm:p-5" aria-label="Leaderboard">
        <SectionTitle
          title="Leaderboard"
          vi="Bảng xếp hạng"
          right={myRank > 0 ? <span className="num rounded-full border-2 border-ink bg-sun px-3 py-1 font-display text-sm font-bold">You: #{myRank}</span> : undefined}
        />
        <ol className="grid gap-2">
          {rows.map((r, i) => {
            const c = getCharacter(r.char)
            return (
              <li
                key={`${r.name}-${r.me}`}
                className={`flex items-center gap-3 rounded-2xl border-2 p-2.5 transition ${r.me ? 'border-ink bg-sun/50' : 'border-ink/10 bg-white/70'}`}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink font-display text-sm font-bold" style={{ background: i === 0 ? '#ffd25e' : i === 1 ? '#dbe5f5' : i === 2 ? '#ffb98a' : '#fff' }}>
                  {i === 0 ? <Crown size={16} /> : <span className="num">{i + 1}</span>}
                </span>
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-ink" style={{ background: c.soft }}>
                  <CharacterArt id={r.char} className="mt-1.5 h-12 w-12" title={c.name} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold">{r.name}{r.me && <span className="ml-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] text-white">YOU</span>}</p>
                  <p className="text-xs text-ink/60">{c.name} · Lv {levelFromXp(r.xp)}</p>
                </div>
                <div className="text-right">
                  <p className="num font-display text-sm font-bold">{r.xp} XP</p>
                  <p className="num flex items-center justify-end gap-1 text-xs font-semibold text-ink/70">
                    <TokenUSDC variant="branded" size={12} /> {usd(r.earned)}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-3 text-xs text-ink/55 text-pretty">Rivals are seeded demo players. Your row updates live as you earn XP and claim simulated rewards.</p>
      </section>
    </div>
  )
}
