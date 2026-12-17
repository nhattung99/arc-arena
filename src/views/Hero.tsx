import { Lock, Plus, Sparkles } from 'lucide-react'
import { GROWTH, MAX_LEVEL, UPGRADE_GAIN, xpForLevel, type Stats } from '@/game/data'
import { useGame } from '@/game/store'
import { CharacterArt } from '@/components/CharacterArt'
import { StatBars } from '@/components/StatBars'
import { Bar, SectionTitle } from '@/components/ui'
import type { View } from '@/components/Chrome'

const UPGRADES: { key: keyof Stats; label: string }[] = [
  { key: 'hp', label: 'Vitality' },
  { key: 'mp', label: 'Focus' },
  { key: 'atk', label: 'Power' },
  { key: 'def', label: 'Guard' },
]

export function Hero({ go }: { go: (v: View) => void }) {
  const { state, derived, dispatch } = useGame()
  const { character, level, stats, progress } = derived
  if (!character) return null
  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-16 pt-5 lg:grid-cols-[1fr_1.1fr]">
      <section className="card overflow-hidden" aria-label="Hero portrait">
        <div className="grid min-h-[320px] place-items-end justify-items-center" style={{ background: `radial-gradient(circle at 50% 86%, #fff 0%, ${character.soft} 45%, ${character.color}66 100%)` }}>
          <CharacterArt id={character.id} className="anim-idle h-[300px] w-[300px]" title={character.name} />
        </div>
        <div className="grid gap-3 border-t-[3px] border-ink p-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>{character.name}</h2>
              <p className="text-xs font-semibold text-ink/60">Level {level} {character.role} · {character.taglineVi}</p>
            </div>
            <button type="button" className="btn btn-white !px-3 text-xs" onClick={() => go('select')}>Switch hero</button>
          </div>
          <Bar value={progress.into} max={progress.need} color="linear-gradient(90deg,#ffd25e,#ff9f5a)" label="XP" text={level >= MAX_LEVEL ? 'MAX LEVEL' : `${progress.into}/${progress.need} to Lv ${level + 1}`} />
        </div>
      </section>

      <div className="grid content-start gap-5">
        <section className="card p-4 sm:p-5" aria-label="Upgrade character">
          <SectionTitle
            title="Upgrade"
            vi="Nâng cấp nhân vật"
            right={<span className="num rounded-full border-2 border-ink bg-sun px-3 py-1 font-display text-sm font-bold">{state.points} point{state.points === 1 ? '' : 's'}</span>}
          />
          <StatBars stats={stats} />
          <p className="mt-3 text-xs text-ink/65 text-pretty">Each level-up grants 1 upgrade point and grows your stats by +{GROWTH.hp} HP, +{GROWTH.mp} MP, +{GROWTH.atk} ATK, +{GROWTH.def} DEF.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {UPGRADES.map((u) => (
              <button key={u.key} type="button" className="btn btn-sky flex-col !gap-0 py-2" disabled={state.points < 1} onClick={() => dispatch({ type: 'upgrade', stat: u.key })}>
                <span className="flex items-center gap-1.5"><Plus size={14} /> {u.label}</span>
                <span className="num text-[11px] font-semibold opacity-70">+{UPGRADE_GAIN[u.key]} {u.key.toUpperCase()}</span>
              </button>
            ))}
          </div>
          {state.points < 1 && <p className="mt-2 text-xs font-semibold text-ink/55">Earn XP from quests and battles to level up and get more points.</p>}
        </section>

        <section className="card p-4 sm:p-5" aria-label="Skills">
          <SectionTitle title="Skills" vi="Kỹ năng" />
          <ul className="grid gap-2">
            {[character.skill, character.ultimate].map((s, i) => {
              const locked = level < s.unlock
              return (
                <li key={s.name} className={`card-soft flex items-start gap-3 p-3 ${locked ? 'opacity-70' : ''}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink" style={{ background: locked ? '#e5e9f2' : character.color }}>
                    {locked ? <Lock size={18} /> : <Sparkles size={18} />}
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold">{s.name} <span className="num text-ink/50">· {s.mp} MP</span></p>
                    <p className="text-xs text-ink/70 text-pretty">{s.desc}</p>
                    <p className="label-caps mt-1">{i === 0 ? 'Starter skill' : locked ? `Unlocks at Lv ${s.unlock}` : 'Ultimate unlocked'}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card p-4 sm:p-5" aria-label="Level roadmap">
          <SectionTitle title="Level roadmap" vi="Lộ trình cấp độ" />
          <ol className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: MAX_LEVEL }, (_, n) => n + 1).map((l) => (
              <li key={l} className={`rounded-xl border-2 p-1.5 text-center ${l <= level ? 'border-ink bg-sun' : 'border-ink/15 bg-white'}`}>
                <p className="font-display text-sm font-bold">Lv {l}</p>
                <p className="num text-[10px] font-semibold text-ink/60">{xpForLevel(l)} XP</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
