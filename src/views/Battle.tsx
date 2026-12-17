import { useCallback, useEffect, useRef, useState } from 'react'
import { Coins, Heart, Lock, Shield, Sparkles, Swords, Zap } from 'lucide-react'
import { MONSTERS, getMonster, type MonsterId } from '@/game/data'
import {
  ANIM_CLASS,
  ATTACK_MP,
  DEFEND_MP,
  HEAL_COST,
  LOSS_XP,
  MOOD_FOR,
  initialBattle,
  rollFoeHit,
  rollPlayerHit,
  scaleFoe,
  sleep,
  type BattleState,
  type Float,
} from '@/game/battle'
import { sound } from '@/audio/engine'
import { useGame } from '@/game/store'
import { CharacterArt, MonsterArt } from '@/components/CharacterArt'
import { Bar, SectionTitle } from '@/components/ui'
import type { View } from '@/components/Chrome'

type Act = 'attack' | 'skill' | 'ultimate' | 'heal' | 'defend'

export function Battle({ go }: { go: (v: View) => void }) {
  const { state, derived, dispatch } = useGame()
  const { character, stats, level } = derived
  const alive = useRef(true)
  const seq = useRef(0)
  const [b, setB] = useState<BattleState>(initialBattle)
  const ref = useRef<BattleState>(b)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const set = useCallback((p: Partial<BattleState>) => {
    ref.current = { ...ref.current, ...p }
    if (alive.current) setB(ref.current)
  }, [])

  const say = (line: string) => set({ log: [line, ...ref.current.log].slice(0, 6) })

  const float = (side: Float['side'], text: string, kind: Float['kind']) => {
    seq.current += 1
    const f: Float = { id: seq.current, side, text, kind }
    set({ floats: [...ref.current.floats, f] })
    setTimeout(() => set({ floats: ref.current.floats.filter((x) => x.id !== f.id) }), 1000)
  }

  const foeOf = () => scaleFoe(getMonster(ref.current.foeId), level)
  const name = character?.name ?? 'Hero'

  const start = (id: MonsterId) => {
    const foe = scaleFoe(getMonster(id), level)
    ref.current = {
      ...initialBattle(),
      phase: 'fight',
      foeId: id,
      fMax: foe.hp,
      fhp: foe.hp,
      pMax: stats.hp,
      php: stats.hp,
      mMax: stats.mp,
      pmp: stats.mp,
      log: [`${foe.name} appears! "${foe.taunt}"`],
    }
    setB(ref.current)
  }

  const finish = (won: boolean) => {
    const foe = foeOf()
    const xp = won ? foe.xp : LOSS_XP
    set({
      phase: won ? 'won' : 'lost',
      busy: false,
      gainedXp: xp,
      pAnim: won ? 'win' : 'ko',
      fAnim: won ? 'ko' : 'win',
      pKey: ref.current.pKey + 1,
      fKey: ref.current.fKey + 1,
    })
    sound.play(won ? 'win' : 'lose')
    say(won ? `${foe.name} is defeated!` : `${name} is knocked out...`)
    if (alive.current) dispatch({ type: 'battleEnd', won, xp, foe: foe.name })
  }

  const foeTurn = async () => {
    const foe = foeOf()
    await sleep(350)
    if (ref.current.burn > 0) {
      const d = 3 + level
      const fhp = Math.max(0, ref.current.fhp - d)
      set({ fhp, burn: ref.current.burn - 1, fAnim: 'hurt', fKey: ref.current.fKey + 1 })
      float('f', `${d}`, 'dmg')
      say(`${foe.name} takes ${d} burn damage.`)
      await sleep(600)
      if (fhp <= 0) return finish(true)
    }
    if (ref.current.stun) {
      set({ stun: false, fAnim: 'idle' })
      float('f', 'Stunned', 'info')
      say(`${foe.name} is stunned and skips a turn!`)
      await sleep(700)
    } else {
      set({ fAnim: 'attack', fKey: ref.current.fKey + 1 })
      sound.play('foeAttack')
      await sleep(380)
      const guarded = ref.current.guard
      const raw = rollFoeHit(foe.atk, stats.def)
      const dmg = guarded ? Math.max(1, Math.round(raw * 0.4)) : raw
      const php = Math.max(0, ref.current.php - dmg)
      sound.play('hit')
      set({ php, pAnim: 'hurt', pKey: ref.current.pKey + 1 })
      float('p', `${dmg}`, 'dmg')
      say(guarded ? `${name} blocks! Only ${dmg} damage.` : `${foe.name} hits ${name} for ${dmg}.`)
      await sleep(600)
      if (php <= 0) return finish(false)
    }
    set({ busy: false, guard: false, pAnim: 'idle', fAnim: 'idle' })
  }

  const act = async (kind: Act) => {
    const cur = ref.current
    if (!character || cur.phase !== 'fight' || cur.busy) return
    const foe = foeOf()
    const skill = kind === 'skill' ? character.skill : kind === 'ultimate' ? character.ultimate : null
    if (skill && (cur.pmp < skill.mp || level < skill.unlock)) return
    if (kind === 'heal' && cur.pmp < HEAL_COST) return
    set({ busy: true })

    if (kind === 'heal') {
      const amt = Math.round(cur.pMax * 0.35)
      sound.play('heal')
      set({ pmp: cur.pmp - HEAL_COST, php: Math.min(cur.pMax, cur.php + amt), pAnim: 'cast', pKey: cur.pKey + 1 })
      float('p', `+${amt}`, 'heal')
      say(`${name} heals ${amt} HP.`)
      await sleep(800)
    } else if (kind === 'defend') {
      sound.play('defend')
      set({ guard: true, pmp: Math.min(cur.mMax, cur.pmp + DEFEND_MP), pAnim: 'cast', pKey: cur.pKey + 1 })
      float('p', 'Guard', 'info')
      say(`${name} braces for impact.`)
      await sleep(700)
    } else {
      if (skill) {
        sound.play(kind === 'ultimate' ? 'ultimate' : 'skill')
        set({ pmp: cur.pmp - skill.mp, pAnim: 'cast', pKey: cur.pKey + 1 })
        say(`${name} uses ${skill.name}!`)
        await sleep(520)
      } else {
        sound.play('attack')
        set({ pAnim: 'attack', pKey: cur.pKey + 1, pmp: Math.min(cur.mMax, cur.pmp + ATTACK_MP) })
        say(`${name} attacks!`)
        await sleep(380)
      }
      const hits = skill?.hits ?? 1
      let total = 0
      for (let h = 0; h < hits; h += 1) {
        const { dmg, crit } = rollPlayerHit(stats.atk, skill?.mult ?? 1, foe.def, Boolean(skill?.pierce))
        total += dmg
        const fhp = Math.max(0, ref.current.fhp - dmg)
        sound.play('hit')
        set({ fhp, fAnim: 'hurt', fKey: ref.current.fKey + 1 })
        float('f', `${dmg}`, crit ? 'crit' : 'dmg')
        await sleep(hits > 2 ? 230 : 480)
        if (fhp <= 0) break
      }
      say(`${foe.name} takes ${total} damage.`)
      if (skill) {
        const r = ref.current
        const patch: Partial<BattleState> = {}
        if (skill.burn) {
          patch.burn = 3
          float('f', 'Burn', 'info')
        }
        if (skill.stun) {
          patch.stun = true
          float('f', 'Dizzy', 'info')
        }
        if (skill.shield) patch.guard = true
        if (skill.lifesteal) {
          const heal = Math.round(total / 2)
          patch.php = Math.min(r.pMax, r.php + heal)
          float('p', `+${heal}`, 'heal')
        }
        if (skill.mpGain) patch.pmp = Math.min(r.mMax, r.pmp + skill.mpGain)
        set(patch)
      }
      if (ref.current.fhp <= 0) return finish(true)
      set({ fAnim: 'idle' })
    }
    await foeTurn()
  }

  const run = (k: Act) => {
    void act(k)
  }

  if (!character) return null
  const foe = scaleFoe(getMonster(b.foeId), level)
  const fighting = b.phase === 'fight'
  const over = b.phase === 'won' || b.phase === 'lost'
  const battleQuest = state.quests.battle
  const tripleQuest = state.quests.triple
  const readyToClaim = battleQuest.status === 'claimable' || tripleQuest.status === 'claimable'

  if (b.phase === 'pick') {
    return (
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-5">
        <SectionTitle title="Pick your opponent" vi="Chọn quái vật để đánh" />
        <ul className="grid gap-4 md:grid-cols-3">
          {MONSTERS.map((m) => {
            const s = scaleFoe(m, level)
            return (
              <li key={m.id}>
                <article className="card flex h-full flex-col overflow-hidden">
                  <div className="grid h-48 place-items-end border-b-[3px] border-ink bg-gradient-to-b from-sky/40 to-mint/40">
                    <MonsterArt id={m.id} className="anim-idle h-44 w-44" title={m.name} />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xl font-bold">{m.name}</h3>
                      <span className={`label-caps rounded-full border-2 border-ink px-2 py-0.5 !text-ink ${m.difficulty === 'Easy' ? 'bg-mint' : m.difficulty === 'Medium' ? 'bg-sun' : 'bg-coral !text-white'}`}>{m.difficulty}</span>
                    </div>
                    <p className="text-xs font-semibold text-ink/60">{m.nameVi}</p>
                    <p className="num text-xs font-bold text-ink/80">HP {s.hp} · ATK {s.atk} · DEF {s.def}</p>
                    <p className="num text-xs font-bold">Win: +{m.xp} XP</p>
                    <button type="button" className="btn btn-coral mt-auto w-full" onClick={() => start(m.id)}>
                      <Swords size={16} /> Fight
                    </button>
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }

  const side = (who: 'p' | 'f') => b.floats.filter((f) => f.side === who)
  const pMood = MOOD_FOR[b.pAnim]
  const fMood = MOOD_FOR[b.fAnim]
  const ultLocked = level < character.ultimate.unlock
  const btnDisabled = !fighting || b.busy

  return (
    <div className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 pt-5">
      <section className="card relative overflow-hidden" aria-label="Battle arena">
        <div
          className="relative grid min-h-[380px] grid-cols-2 items-end gap-2 px-2 pb-4 pt-24 sm:min-h-[480px] sm:px-8"
          style={{ background: 'linear-gradient(180deg,#9ad8ff 0%,#dff4ff 52%,#8fe3a6 52.1%,#5fcf85 100%)', '--lunge': 'min(24vw,150px)' } as React.CSSProperties}
        >
          {/* player */}
          <div className="relative flex flex-col items-center">
            <div className="absolute -top-20 left-0 w-full max-w-[220px] rounded-2xl border-[3px] border-ink bg-white p-2 sm:-top-20">
              <p className="num flex justify-between font-display text-xs font-bold"><span>{character.name}</span><span>Lv {level}</span></p>
              <Bar value={b.php} max={b.pMax} color="linear-gradient(90deg,#ff6b7a,#ff9f5a)" height={12} />
              <div className="mt-1"><Bar value={b.pmp} max={b.mMax} color="#7cc8ff" height={9} text={`MP ${b.pmp}/${b.mMax}`} /></div>
              <p className="num mt-0.5 text-right text-[10px] font-bold text-ink/60">HP {b.php}/{b.pMax}{b.guard ? ' · Guard' : ''}</p>
            </div>
            <div className="absolute bottom-1 h-6 w-40 rounded-[50%] bg-ink/20" />
            {side('p').map((f) => <FloatText key={f.id} f={f} />)}
            <div key={`p${b.pKey}`} className={ANIM_CLASS.p[b.pAnim]}>
              <CharacterArt id={character.id} mood={pMood} className="h-40 w-40 sm:h-64 sm:w-64 lg:h-72 lg:w-72" title={character.name} />
            </div>
          </div>
          {/* foe */}
          <div className="relative flex flex-col items-center">
            <div className="absolute -top-20 right-0 w-full max-w-[220px] rounded-2xl border-[3px] border-ink bg-white p-2">
              <p className="flex justify-between font-display text-xs font-bold"><span>{foe.name}</span><span className="text-ink/50">{foe.difficulty}</span></p>
              <Bar value={b.fhp} max={b.fMax} color="linear-gradient(90deg,#ff6b7a,#ff9f5a)" height={12} />
              <p className="num mt-0.5 flex justify-between text-[10px] font-bold text-ink/60"><span>{b.burn > 0 ? `Burning ${b.burn}` : b.stun ? 'Stunned' : ''}</span><span>HP {b.fhp}/{b.fMax}</span></p>
            </div>
            <div className="absolute bottom-1 h-6 w-40 rounded-[50%] bg-ink/20" />
            {side('f').map((f) => <FloatText key={f.id} f={f} />)}
            <div key={`f${b.fKey}`} className={ANIM_CLASS.f[b.fAnim]}>
              <MonsterArt id={b.foeId} mood={fMood} className="h-40 w-40 sm:h-64 sm:w-64 lg:h-72 lg:w-72" title={foe.name} />
            </div>
          </div>

          {over && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-ink/35 p-4">
              <div className="anim-pop card w-full max-w-sm bg-white p-5 text-center">
                <p className="label-caps">{b.phase === 'won' ? 'Victory' : 'Defeat'}</p>
                <h3 className="font-display text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>{b.phase === 'won' ? 'You won!' : 'Knocked out'}</h3>
                <p className="num mt-1 text-sm font-bold">+{b.gainedXp} XP</p>
                {b.phase === 'won' && readyToClaim && (
                  <p className="mt-1 text-xs font-semibold text-ink/70">A quest reward is ready to claim.</p>
                )}
                {b.phase === 'lost' && <p className="mt-1 text-xs text-ink/70">Heal and defend more, or try an easier foe.</p>}
                <div className="mt-4 grid gap-2">
                  {b.phase === 'won' && readyToClaim && (
                    <button type="button" className="btn btn-mint shine" onClick={() => dispatch({ type: 'claimAll' })}><Coins size={16} /> Claim rewards · Nhận thưởng</button>
                  )}
                  <button type="button" className="btn btn-sun" onClick={() => set({ ...initialBattle() })}>Fight again</button>
                  <button type="button" className="btn btn-white" onClick={() => go('quests')}>Quest board</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="card p-3 sm:p-4" aria-label="Battle actions">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <button type="button" className="btn btn-sun flex-col !gap-0 py-2" disabled={btnDisabled} onClick={() => run('attack')}>
            <span className="flex items-center gap-1.5"><Swords size={16} /> Attack</span>
            <span className="num text-[10px] font-semibold opacity-70">+{ATTACK_MP} MP</span>
          </button>
          <button type="button" className="btn btn-sky flex-col !gap-0 py-2" disabled={btnDisabled || b.pmp < character.skill.mp} onClick={() => run('skill')} title={character.skill.desc}>
            <span className="flex items-center gap-1.5"><Sparkles size={16} /> {character.skill.name}</span>
            <span className="num text-[10px] font-semibold opacity-70">{character.skill.mp} MP</span>
          </button>
          <button type="button" className="btn btn-grape flex-col !gap-0 py-2" disabled={btnDisabled || ultLocked || b.pmp < character.ultimate.mp} onClick={() => run('ultimate')} title={character.ultimate.desc}>
            <span className="flex items-center gap-1.5">{ultLocked ? <Lock size={16} /> : <Sparkles size={16} />} {character.ultimate.name}</span>
            <span className="num text-[10px] font-semibold opacity-70">{ultLocked ? `Unlocks Lv ${character.ultimate.unlock}` : `${character.ultimate.mp} MP`}</span>
          </button>
          <button type="button" className="btn btn-mint flex-col !gap-0 py-2" disabled={btnDisabled || b.pmp < HEAL_COST} onClick={() => run('heal')}>
            <span className="flex items-center gap-1.5"><Heart size={16} /> Heal</span>
            <span className="num text-[10px] font-semibold opacity-70">{HEAL_COST} MP · 35% HP</span>
          </button>
          <button type="button" className="btn btn-white col-span-2 flex-col !gap-0 py-2 sm:col-span-1" disabled={btnDisabled} onClick={() => run('defend')}>
            <span className="flex items-center gap-1.5"><Shield size={16} /> Defend</span>
            <span className="num text-[10px] font-semibold opacity-70">-60% dmg · +{DEFEND_MP} MP</span>
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-ink/55"><Zap size={12} /> Battle log</div>
        <ol className="mt-1 grid gap-0.5 text-sm" aria-live="polite">
          {b.log.map((l, i) => (
            <li key={`${l}-${i}`} className={i === 0 ? 'font-semibold text-ink' : 'text-ink/55'}>{l}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function FloatText({ f }: { f: Float }) {
  const color = f.kind === 'heal' ? '#1fa866' : f.kind === 'crit' ? '#ff6b00' : f.kind === 'info' ? '#6b4bd6' : '#e5314a'
  return (
    <span
      className="dmg absolute inset-x-0 top-[22%] z-10 text-center font-display font-bold"
      style={{ color, fontSize: f.kind === 'crit' ? 38 : 30, textShadow: '0 2px 0 #fff, 0 0 8px #fff, 2px 0 0 #fff, -2px 0 0 #fff' }}
    >
      {f.kind === 'crit' ? `${f.text}!` : f.text}
    </span>
  )
}
