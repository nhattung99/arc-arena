import { Check, Sparkles } from 'lucide-react'
import { CHARACTERS, MAX_LEVEL, statsFor, type CharId } from '@/game/data'
import { useGame } from '@/game/store'
import { CharacterArt } from '@/components/CharacterArt'
import { StatBars } from '@/components/StatBars'
import { SectionTitle } from '@/components/ui'

export function Select({ onPick }: { onPick: (id: CharId) => void }) {
  const { state, derived } = useGame()
  const level = Math.min(MAX_LEVEL, derived.level)
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-6">
      <div className="mb-6 text-center">
        <p className="label-caps">Arc Arena · Step 1</p>
        <h2 className="font-display text-4xl font-bold text-balance sm:text-5xl" style={{ letterSpacing: '-0.035em' }}>
          Choose your hero
        </h2>
        <p className="mt-1 text-sm font-semibold text-ink/60">Chọn nhân vật của bạn. Each hero has its own skill and ultimate.</p>
      </div>
      <SectionTitle title="Hero roster" vi="Danh sách nhân vật" />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CHARACTERS.map((c) => {
          const picked = state.charId === c.id
          return (
            <li key={c.id}>
              <article className="card flex h-full flex-col overflow-hidden" style={picked ? { background: c.soft } : undefined}>
                <div className="relative grid h-56 place-items-end overflow-hidden border-b-[3px] border-ink" style={{ background: `radial-gradient(circle at 50% 80%, #fff 0%, ${c.soft} 55%, ${c.color}55 100%)` }}>
                  <span className="label-caps absolute left-3 top-3 rounded-full border-2 border-ink bg-white px-2.5 py-1 !text-ink">{c.role}</span>
                  {picked && (
                    <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-mint">
                      <Check size={16} />
                    </span>
                  )}
                  <CharacterArt id={c.id} className="anim-idle h-52 w-52" title={c.name} />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold" style={{ letterSpacing: '-0.02em' }}>{c.name}</h3>
                    <p className="text-xs font-semibold text-ink/60">{c.taglineVi} · {c.tagline}</p>
                  </div>
                  <StatBars stats={statsFor(c.id, picked ? level : 1, picked ? state.bonus : { hp: 0, mp: 0, atk: 0, def: 0 })} />
                  <div className="card-soft p-3">
                    <p className="label-caps flex items-center gap-1"><Sparkles size={12} /> Skill</p>
                    <p className="font-display text-sm font-bold">{c.skill.name} <span className="num text-ink/50">· {c.skill.mp} MP</span></p>
                    <p className="text-xs text-ink/70 text-pretty">{c.skill.desc}</p>
                    <p className="label-caps mt-2">Ultimate · Lv {c.ultimate.unlock}</p>
                    <p className="font-display text-sm font-bold">{c.ultimate.name}</p>
                    <p className="text-xs text-ink/70 text-pretty">{c.ultimate.desc}</p>
                  </div>
                  <button type="button" onClick={() => onPick(c.id)} className="btn btn-sun mt-auto w-full">
                    {picked ? 'Continue with ' + c.name : 'Pick ' + c.name}
                  </button>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
