import { Swords, Sparkles } from 'lucide-react'
import { QUESTS, type QuestId } from '@/game/data'
import { useGame } from '@/game/store'
import { CharacterArt } from '@/components/CharacterArt'
import { QuestRow } from '@/components/QuestRow'
import { StatBars } from '@/components/StatBars'
import { Bar, SectionTitle } from '@/components/ui'
import type { View } from '@/components/Chrome'

export function Arena({ go, onQuest }: { go: (v: View) => void; onQuest: (id: QuestId) => void }) {
  const { derived } = useGame()
  const { character, level, stats, progress } = derived
  if (!character) return null
  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-16 pt-5 lg:grid-cols-[1fr_1.25fr_1fr]">
      {/* Stage */}
      <section className="card relative order-1 overflow-hidden lg:order-2" aria-label="Hero stage">
        <div
          className="relative grid min-h-[360px] place-items-end justify-items-center overflow-hidden sm:min-h-[460px]"
          style={{ background: `radial-gradient(circle at 50% 86%, #fff 0%, ${character.soft} 45%, ${character.color}66 100%)` }}
        >
          <span className="absolute left-4 top-4 rounded-full border-2 border-ink bg-white px-3 py-1 font-display text-xs font-bold">Lv {level}</span>
          <span className="label-caps absolute right-4 top-4 rounded-full border-2 border-ink bg-white px-3 py-1 !text-ink">{character.role}</span>
          <Sparkles className="anim-float absolute left-[14%] top-[26%] text-sun" size={26} />
          <Sparkles className="anim-float absolute right-[16%] top-[38%] text-grape" size={20} style={{ animationDelay: '1s' }} />
          <div className="absolute bottom-6 h-10 w-64 rounded-[50%] bg-ink/15" />
          <CharacterArt id={character.id} className="anim-idle relative h-[300px] w-[300px] sm:h-[400px] sm:w-[400px]" title={character.name} />
        </div>
        <div className="grid gap-3 border-t-[3px] border-ink bg-white p-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>{character.name}</h2>
              <p className="text-xs font-semibold text-ink/60">{character.taglineVi} · {character.tagline}</p>
            </div>
            <button type="button" className="btn btn-white !px-3 text-xs" onClick={() => go('select')}>Switch</button>
          </div>
          <Bar value={progress.into} max={progress.need} color="linear-gradient(90deg,#ffd25e,#ff9f5a)" label="XP to next level" text={level >= 10 ? 'MAX' : `${progress.into}/${progress.need}`} />
          <button type="button" onClick={() => go('battle')} className="btn btn-coral shine min-h-[52px] text-base">
            <Swords size={20} />
            Enter battle · Đánh quái
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="card order-2 p-4 lg:order-1" aria-label="Hero stats">
        <SectionTitle title="Stats" vi="Chỉ số" />
        <StatBars stats={stats} />
        <div className="mt-4 grid gap-2">
          {[character.skill, character.ultimate].map((s, i) => {
            const locked = level < s.unlock
            return (
              <div key={s.name} className={`card-soft p-3 ${locked ? 'opacity-60' : ''}`}>
                <p className="label-caps">{i === 0 ? 'Skill' : `Ultimate · unlocks Lv ${s.unlock}`}</p>
                <p className="font-display text-sm font-bold">{s.name} <span className="num text-ink/50">· {s.mp} MP</span></p>
                <p className="text-xs text-ink/70 text-pretty">{s.desc}</p>
              </div>
            )
          })}
        </div>
        <button type="button" className="btn btn-grape mt-4 w-full" onClick={() => go('hero')}>Upgrade · Nâng cấp</button>
      </section>

      {/* Quests */}
      <section className="card order-3 p-4" aria-label="Today's quests">
        <SectionTitle title="Today" vi="Điểm danh hằng ngày" />
        <ul className="grid gap-2">
          {QUESTS.map((q) => (
            <QuestRow key={q.id} def={q} onAction={onQuest} />
          ))}
        </ul>
        <button type="button" className="btn btn-white mt-3 w-full" onClick={() => go('quests')}>Open quest board</button>
      </section>
    </div>
  )
}
