export type IntentId =
  | 'battle'
  | 'claim'
  | 'upgrade'
  | 'checkin'
  | 'quiz'
  | 'leaderboard'
  | 'profile'
  | 'quests'
  | 'arena'
  | 'heroes'

interface IntentDef {
  id: IntentId
  label: string
  labelVi: string
  keywords: string[]
}

/** Keywords are matched on accent-stripped, lowercase text. */
export const INTENTS: IntentDef[] = [
  { id: 'upgrade', label: 'upgrade character', labelVi: 'nâng cấp nhân vật', keywords: ['upgrade', 'level up', 'power up', 'nang cap', 'nang cap nhan vat', 'tang suc manh'] },
  { id: 'claim', label: 'claim reward', labelVi: 'nhận thưởng', keywords: ['claim', 'reward', 'collect', 'payout', 'nhan thuong', 'lanh thuong', 'thuong'] },
  { id: 'checkin', label: 'daily check-in', labelVi: 'điểm danh', keywords: ['check-in', 'check in', 'checkin', 'diem danh'] },
  { id: 'quiz', label: 'start quiz', labelVi: 'làm quiz', keywords: ['quiz', 'trivia', 'question', 'lam quiz', 'cau do', 'tra loi'] },
  { id: 'battle', label: 'battle a monster', labelVi: 'đánh quái', keywords: ['battle', 'fight', 'monster', 'attack', 'hunt', 'danh quai', 'danh', 'chien dau', 'quai', 'san quai'] },
  { id: 'leaderboard', label: 'show leaderboard', labelVi: 'bảng xếp hạng', keywords: ['leaderboard', 'ranking', 'rank', 'scoreboard', 'bang xep hang', 'xep hang'] },
  { id: 'profile', label: 'open profile', labelVi: 'hồ sơ', keywords: ['profile', 'history', 'ho so', 'lich su'] },
  { id: 'quests', label: 'show quests', labelVi: 'nhiệm vụ', keywords: ['quest', 'mission', 'task', 'nhiem vu'] },
  { id: 'heroes', label: 'change character', labelVi: 'đổi nhân vật', keywords: ['change character', 'switch character', 'pick character', 'select character', 'doi nhan vat', 'chon nhan vat'] },
  { id: 'arena', label: 'go home', labelVi: 'về đấu trường', keywords: ['home', 'arena', 'back', 'trang chu', 've nha', 'dau truong'] },
]

export const EXAMPLE_COMMANDS: { text: string; id: IntentId }[] = [
  { text: 'battle a monster', id: 'battle' },
  { text: 'đánh quái', id: 'battle' },
  { text: 'claim reward', id: 'claim' },
  { text: 'nhận thưởng', id: 'claim' },
  { text: 'daily check-in', id: 'checkin' },
  { text: 'điểm danh', id: 'checkin' },
  { text: 'start quiz', id: 'quiz' },
  { text: 'làm quiz', id: 'quiz' },
  { text: 'upgrade character', id: 'upgrade' },
  { text: 'nâng cấp nhân vật', id: 'upgrade' },
  { text: 'show leaderboard', id: 'leaderboard' },
  { text: 'bảng xếp hạng', id: 'leaderboard' },
]

export const normalize = (input: string): string =>
  input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Returns the best matching intent, preferring longer keyword matches. */
export function parseIntent(input: string): IntentId | null {
  const text = normalize(input)
  if (!text) return null
  let best: { id: IntentId; score: number } | null = null
  for (const def of INTENTS) {
    for (const kw of def.keywords) {
      const hit = text === kw || ` ${text} `.includes(` ${kw} `)
      if (hit && (!best || kw.length > best.score)) best = { id: def.id, score: kw.length }
    }
  }
  return best ? best.id : null
}

export const HINT = INTENTS.map((i) => `"${i.label}" / "${i.labelVi}"`).slice(0, 7).join(', ')
