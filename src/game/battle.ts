import type { Monster, MonsterId } from './data'

export type Anim = 'idle' | 'attack' | 'hurt' | 'cast' | 'win' | 'ko'
export type Phase = 'pick' | 'fight' | 'won' | 'lost'

export interface Float {
  id: number
  side: 'p' | 'f'
  text: string
  kind: 'dmg' | 'heal' | 'crit' | 'info'
}

export interface BattleState {
  phase: Phase
  foeId: MonsterId
  fMax: number
  fhp: number
  pMax: number
  php: number
  mMax: number
  pmp: number
  guard: boolean
  burn: number
  stun: boolean
  busy: boolean
  pAnim: Anim
  fAnim: Anim
  pKey: number
  fKey: number
  log: string[]
  floats: Float[]
  gainedXp: number
}

export const initialBattle = (): BattleState => ({
  phase: 'pick',
  foeId: 'slime',
  fMax: 1,
  fhp: 1,
  pMax: 1,
  php: 1,
  mMax: 1,
  pmp: 1,
  guard: false,
  burn: 0,
  stun: false,
  busy: false,
  pAnim: 'idle',
  fAnim: 'idle',
  pKey: 0,
  fKey: 0,
  log: [],
  floats: [],
  gainedXp: 0,
})

export const HEAL_COST = 10
export const DEFEND_MP = 5
export const ATTACK_MP = 4
export const LOSS_XP = 8

/** Monsters grow with the player so fights stay tense. */
export function scaleFoe(m: Monster, level: number): Monster {
  const f = 1 + 0.12 * (level - 1)
  return { ...m, hp: Math.round(m.hp * f), atk: Math.round(m.atk * f), def: Math.round(m.def * (1 + 0.06 * (level - 1))) }
}

export function rollPlayerHit(atk: number, mult: number, foeDef: number, pierce: boolean): { dmg: number; crit: boolean } {
  const crit = Math.random() < 0.12
  const base = atk * mult * (0.88 + Math.random() * 0.24) - (pierce ? 0 : foeDef * 0.5)
  return { dmg: Math.max(1, Math.round(base * (crit ? 1.5 : 1))), crit }
}

export function rollFoeHit(atk: number, def: number): number {
  return Math.max(1, Math.round(atk * (0.85 + Math.random() * 0.3) - def * 0.5))
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

export const ANIM_CLASS = {
  p: { idle: 'anim-idle', attack: 'anim-attack-right', hurt: 'anim-hurt', cast: 'anim-cast', win: 'anim-win', ko: 'anim-ko' },
  f: { idle: 'anim-idle', attack: 'anim-attack-left', hurt: 'anim-hurt', cast: 'anim-cast', win: 'anim-win', ko: 'anim-ko' },
} as const

export const MOOD_FOR: Record<Anim, 'idle' | 'attack' | 'hurt' | 'win' | 'ko'> = {
  idle: 'idle',
  attack: 'attack',
  hurt: 'hurt',
  cast: 'attack',
  win: 'win',
  ko: 'ko',
}
