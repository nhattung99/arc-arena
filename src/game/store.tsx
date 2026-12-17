import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react'
import {
  CHARACTERS,
  MAX_LEVEL,
  QUESTS,
  QUEST_POOL_START,
  UPGRADE_GAIN,
  getCharacter,
  levelFromXp,
  levelProgress,
  statsFor,
  type Character,
  type CharId,
  type QuestId,
  type Stats,
} from './data'
import { usd } from './format'

export type QuestStatus = 'open' | 'claimable' | 'claimed'

export interface QuestState {
  status: QuestStatus
  progress: number
}

export interface LogEntry {
  id: string
  ts: number
  title: string
  xp: number
}

export interface ClaimEntry {
  id: string
  ts: number
  title: string
  amount: number // micro-USDC
  source?: 'simulated' | 'onchain'
  tx?: string
}

export interface Fx {
  id: number
  kind: 'levelup' | 'claim' | 'win'
  label: string
}

export interface GameState {
  day: string
  charId: CharId | null
  xp: number
  points: number
  bonus: Stats
  pool: number
  rewards: number
  streak: number
  lastCheckin: string
  wins: number
  losses: number
  quests: Record<QuestId, QuestState>
  questLog: LogEntry[]
  claimLog: ClaimEntry[]
  fx: Fx | null
}

export type Action =
  | { type: 'select'; charId: CharId }
  | { type: 'checkin' }
  | { type: 'quizDone'; correct: number; total: number }
  | { type: 'battleEnd'; won: boolean; xp: number; foe: string }
  | { type: 'claim'; questId: QuestId }
  | { type: 'claimAll' }
  | { type: 'claimOnchain'; questId: QuestId; tx: string }
  | { type: 'upgrade'; stat: keyof Stats }
  | { type: 'clearFx' }
  | { type: 'reset' }

const todayKey = (): string => new Date().toISOString().slice(0, 10)
const uid = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const ZERO: Stats = { hp: 0, mp: 0, atk: 0, def: 0 }

const freshQuests = (): Record<QuestId, QuestState> => ({
  checkin: { status: 'open', progress: 0 },
  quiz: { status: 'open', progress: 0 },
  battle: { status: 'open', progress: 0 },
  triple: { status: 'open', progress: 0 },
})

export const initialState = (): GameState => ({
  day: todayKey(),
  charId: null,
  xp: 0,
  points: 0,
  bonus: { ...ZERO },
  pool: QUEST_POOL_START,
  rewards: 0,
  streak: 0,
  lastCheckin: '',
  wins: 0,
  losses: 0,
  quests: freshQuests(),
  questLog: [],
  claimLog: [],
  fx: null,
})

const questDef = (id: QuestId) => QUESTS.find((q) => q.id === id)!

function addXp(s: GameState, amount: number): GameState {
  const before = levelFromXp(s.xp)
  const xp = s.xp + amount
  const after = levelFromXp(xp)
  if (after > before) {
    return { ...s, xp, points: s.points + (after - before), fx: { id: Date.now(), kind: 'levelup', label: `Level ${after}!` } }
  }
  return { ...s, xp }
}

function progressQuest(s: GameState, id: QuestId, by = 1): GameState {
  const q = s.quests[id]
  if (q.status !== 'open') return s
  const def = questDef(id)
  const progress = Math.min(def.goal, q.progress + by)
  const done = progress >= def.goal
  let next: GameState = { ...s, quests: { ...s.quests, [id]: { status: done ? 'claimable' : 'open', progress } } }
  if (done) {
    next = addXp(next, def.xp)
    next = { ...next, questLog: [{ id: uid(), ts: Date.now(), title: `${def.title} completed`, xp: def.xp }, ...next.questLog].slice(0, 40) }
  }
  return next
}

function claimOne(s: GameState, id: QuestId): GameState {
  const q = s.quests[id]
  const def = questDef(id)
  if (q.status !== 'claimable' || s.pool < def.reward) return s
  return {
    ...s,
    pool: s.pool - def.reward,
    rewards: s.rewards + def.reward,
    quests: { ...s.quests, [id]: { ...q, status: 'claimed' } },
    claimLog: [{ id: uid(), ts: Date.now(), title: def.title, amount: def.reward, source: 'simulated' as const }, ...s.claimLog].slice(0, 40),
  }
}

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'select':
      return { ...s, charId: a.charId }
    case 'checkin': {
      if (s.quests.checkin.status !== 'open') return s
      const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
      const streak = s.lastCheckin === y ? s.streak + 1 : 1
      return progressQuest({ ...s, streak, lastCheckin: s.day }, 'checkin')
    }
    case 'quizDone': {
      if (s.quests.quiz.status !== 'open') return s
      let next = addXp(s, a.correct * 6)
      next = { ...next, questLog: [{ id: uid(), ts: Date.now(), title: `Quiz score ${a.correct}/${a.total}`, xp: a.correct * 6 }, ...next.questLog].slice(0, 40) }
      return a.correct >= 3 ? progressQuest(next, 'quiz') : next
    }
    case 'battleEnd': {
      if (!a.won) {
        const next = addXp({ ...s, losses: s.losses + 1 }, a.xp)
        return { ...next, questLog: [{ id: uid(), ts: Date.now(), title: `Fell to ${a.foe}`, xp: a.xp }, ...next.questLog].slice(0, 40) }
      }
      let next = addXp({ ...s, wins: s.wins + 1 }, a.xp)
      next = { ...next, questLog: [{ id: uid(), ts: Date.now(), title: `Defeated ${a.foe}`, xp: a.xp }, ...next.questLog].slice(0, 40) }
      next = progressQuest(next, 'battle')
      next = progressQuest(next, 'triple')
      return next.fx ? next : { ...next, fx: { id: Date.now(), kind: 'win', label: 'Victory!' } }
    }
    case 'claim': {
      const next = claimOne(s, a.questId)
      return next === s ? s : { ...next, fx: { id: Date.now(), kind: 'claim', label: `+${questDef(a.questId).title}` } }
    }
    case 'claimAll': {
      let next = s
      for (const q of QUESTS) next = claimOne(next, q.id)
      return next === s ? s : { ...next, fx: { id: Date.now(), kind: 'claim', label: 'Rewards claimed' } }
    }
    case 'claimOnchain': {
      const q = s.quests[a.questId]
      if (q.status !== 'claimable') return s
      const def = questDef(a.questId)
      return {
        ...s,
        rewards: s.rewards + def.reward,
        quests: { ...s.quests, [a.questId]: { ...q, status: 'claimed' } },
        claimLog: [{ id: uid(), ts: Date.now(), title: def.title, amount: def.reward, source: 'onchain' as const, tx: a.tx }, ...s.claimLog].slice(0, 40),
        fx: { id: Date.now(), kind: 'claim', label: `+${usd(def.reward)} USDC onchain` },
      }
    }
    case 'upgrade': {
      if (s.points < 1) return s
      return { ...s, points: s.points - 1, bonus: { ...s.bonus, [a.stat]: s.bonus[a.stat] + UPGRADE_GAIN[a.stat] } }
    }
    case 'clearFx':
      return { ...s, fx: null }
    case 'reset':
      return { ...initialState(), charId: s.charId }
  }
}

/* ---------- persistence ---------- */

const storageKey = (who: string): string => `arc-quest-arena:v1:${who}`

function load(who: string): GameState {
  const base = initialState()
  try {
    const raw = localStorage.getItem(storageKey(who))
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<GameState>
    const merged: GameState = { ...base, ...saved, bonus: { ...base.bonus, ...saved.bonus }, quests: { ...base.quests, ...saved.quests }, fx: null }
    if (merged.charId && !CHARACTERS.some((c) => c.id === merged.charId)) merged.charId = null
    if (merged.day !== todayKey()) {
      merged.day = todayKey()
      merged.quests = freshQuests()
    }
    return merged
  } catch {
    return base
  }
}

/* ---------- context ---------- */

interface Derived {
  character: Character | null
  level: number
  stats: Stats
  progress: ReturnType<typeof levelProgress>
}

interface Ctx {
  state: GameState
  dispatch: Dispatch<Action>
  derived: Derived
  who: string
}

const GameContext = createContext<Ctx | null>(null)

export function GameProvider({ who, children }: { who: string; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, who, load)

  useEffect(() => {
    const { fx: _fx, ...persist } = state
    void _fx
    try {
      localStorage.setItem(storageKey(who), JSON.stringify(persist))
    } catch {
      /* storage unavailable: progress stays in memory */
    }
  }, [state, who])

  const derived = useMemo<Derived>(() => {
    const level = Math.min(MAX_LEVEL, levelFromXp(state.xp))
    const character = state.charId ? getCharacter(state.charId) : null
    return {
      character,
      level,
      stats: statsFor(state.charId ?? 'panda', level, state.bonus),
      progress: levelProgress(state.xp),
    }
  }, [state.xp, state.charId, state.bonus])

  const value = useMemo(() => ({ state, dispatch, derived, who }), [state, derived, who])
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame(): Ctx {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used inside GameProvider')
  return ctx
}
