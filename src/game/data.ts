import { parseUsdc } from '@/onchain-money'

export type CharId = 'panda' | 'fox' | 'robot' | 'dragon' | 'cat' | 'owl'

export interface Stats {
  hp: number
  mp: number
  atk: number
  def: number
}

export interface Skill {
  name: string
  desc: string
  mp: number
  unlock: number
  hits: number
  mult: number
  pierce?: boolean
  burn?: boolean
  lifesteal?: boolean
  stun?: boolean
  shield?: boolean
  mpGain?: number
}

export interface Character {
  id: CharId
  name: string
  role: string
  tagline: string
  taglineVi: string
  color: string
  soft: string
  base: Stats
  skill: Skill
  ultimate: Skill
}

export const GROWTH: Stats = { hp: 12, mp: 5, atk: 2.2, def: 1 }
export const UPGRADE_GAIN: Stats = { hp: 10, mp: 5, atk: 2, def: 1.5 }
export const MAX_LEVEL = 10

export const CHARACTERS: Character[] = [
  {
    id: 'panda',
    name: 'Panda Knight',
    role: 'Guardian',
    tagline: 'Heavy armor, soft heart.',
    taglineVi: 'Hiệp sĩ gấu trúc',
    color: '#7cc8ff',
    soft: '#dff2ff',
    base: { hp: 125, mp: 36, atk: 13, def: 8 },
    skill: { name: 'Bamboo Bash', desc: 'Shield slam for 1.6x damage and braces you against the next hit.', mp: 10, unlock: 1, hits: 1, mult: 1.6, shield: true },
    ultimate: { name: 'Royal Bamboo Storm', desc: 'Three crushing sword sweeps and a full guard.', mp: 24, unlock: 4, hits: 3, mult: 1.15, shield: true },
  },
  {
    id: 'fox',
    name: 'Fox Mage',
    role: 'Spellcaster',
    tagline: 'Sparks, tricks and foxfire.',
    taglineVi: 'Pháp sư cáo',
    color: '#ff9f5a',
    soft: '#ffe9d6',
    base: { hp: 92, mp: 60, atk: 15, def: 4 },
    skill: { name: 'Foxfire Burst', desc: '1.9x magic damage and sets the foe ablaze for 3 turns.', mp: 12, unlock: 1, hits: 1, mult: 1.9, burn: true },
    ultimate: { name: 'Nine-Tail Nova', desc: '3.1x blast that burns and ignores armor.', mp: 28, unlock: 4, hits: 1, mult: 3.1, burn: true, pierce: true },
  },
  {
    id: 'robot',
    name: 'Mini Robot',
    role: 'Gadgeteer',
    tagline: 'Beep, boop, boom.',
    taglineVi: 'Rô-bốt nhỏ',
    color: '#5fe3d0',
    soft: '#d9fbf4',
    base: { hp: 108, mp: 44, atk: 14, def: 6 },
    skill: { name: 'Laser Beam', desc: '1.8x beam that pierces armor and recharges 6 MP.', mp: 9, unlock: 1, hits: 1, mult: 1.8, pierce: true, mpGain: 6 },
    ultimate: { name: 'Overclock Barrage', desc: 'Four rapid shots that pierce armor.', mp: 24, unlock: 4, hits: 4, mult: 0.95, pierce: true },
  },
  {
    id: 'dragon',
    name: 'Baby Dragon',
    role: 'Brawler',
    tagline: 'Tiny wings, huge appetite.',
    taglineVi: 'Rồng con',
    color: '#7ae582',
    soft: '#e0fbe2',
    base: { hp: 118, mp: 38, atk: 16, def: 5 },
    skill: { name: 'Ember Breath', desc: '1.7x fire that leaves the foe burning for 3 turns.', mp: 11, unlock: 1, hits: 1, mult: 1.7, burn: true },
    ultimate: { name: 'Mighty Roar', desc: '2.8x shockwave that stuns the foe for a turn.', mp: 26, unlock: 4, hits: 1, mult: 2.8, stun: true },
  },
  {
    id: 'cat',
    name: 'Ninja Cat',
    role: 'Assassin',
    tagline: 'Silent paws, sharp claws.',
    taglineVi: 'Mèo ninja',
    color: '#ff6b7a',
    soft: '#ffe0e4',
    base: { hp: 96, mp: 42, atk: 17, def: 4 },
    skill: { name: 'Shadow Slash', desc: 'Two quick slashes at 1.05x each.', mp: 9, unlock: 1, hits: 2, mult: 1.05 },
    ultimate: { name: 'Nine Lives Flurry', desc: 'Five blinding strikes at 0.9x each.', mp: 25, unlock: 4, hits: 5, mult: 0.9 },
  },
  {
    id: 'owl',
    name: 'Wise Owl',
    role: 'Scholar',
    tagline: 'Reads the foe like a book.',
    taglineVi: 'Cú thông thái',
    color: '#a58bff',
    soft: '#eae3ff',
    base: { hp: 104, mp: 56, atk: 13, def: 6 },
    skill: { name: 'Wisdom Beam', desc: '1.5x light that heals you for half the damage dealt.', mp: 10, unlock: 1, hits: 1, mult: 1.5, lifesteal: true },
    ultimate: { name: 'Moonlit Verdict', desc: '2.4x judgement that stuns and restores 12 MP.', mp: 24, unlock: 4, hits: 1, mult: 2.4, stun: true, mpGain: 12 },
  },
]

export const getCharacter = (id: CharId): Character => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]

/* ---------- Levels ---------- */

/** Cumulative XP needed to reach a level. */
export const xpForLevel = (level: number): number => (level <= 1 ? 0 : 25 * (level - 1) * (level + 2))

export function levelFromXp(xp: number): number {
  let level = 1
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level += 1
  return level
}

export function levelProgress(xp: number): { level: number; into: number; need: number; pct: number } {
  const level = levelFromXp(xp)
  if (level >= MAX_LEVEL) return { level, into: 1, need: 1, pct: 1 }
  const base = xpForLevel(level)
  const need = xpForLevel(level + 1) - base
  const into = xp - base
  return { level, into, need, pct: into / need }
}

export function statsFor(charId: CharId, level: number, bonus: Stats): Stats {
  const c = getCharacter(charId)
  const l = level - 1
  return {
    hp: Math.round(c.base.hp + GROWTH.hp * l + bonus.hp),
    mp: Math.round(c.base.mp + GROWTH.mp * l + bonus.mp),
    atk: Math.round(c.base.atk + GROWTH.atk * l + bonus.atk),
    def: Math.round(c.base.def + GROWTH.def * l + bonus.def),
  }
}

/* ---------- Monsters ---------- */

export type MonsterId = 'slime' | 'bat' | 'shroom'

export interface Monster {
  id: MonsterId
  name: string
  nameVi: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  hp: number
  atk: number
  def: number
  xp: number
  taunt: string
}

export const MONSTERS: Monster[] = [
  { id: 'slime', name: 'Jelly Slime', nameVi: 'Slime thạch', difficulty: 'Easy', hp: 62, atk: 9, def: 2, xp: 40, taunt: 'Bloop!' },
  { id: 'bat', name: 'Spooky Bat', nameVi: 'Dơi ma', difficulty: 'Medium', hp: 92, atk: 13, def: 4, xp: 65, taunt: 'Eeek!' },
  { id: 'shroom', name: 'Grumpy Shroom', nameVi: 'Nấm cáu kỉnh', difficulty: 'Hard', hp: 135, atk: 17, def: 7, xp: 95, taunt: 'Grrmph!' },
]

export const getMonster = (id: MonsterId): Monster => MONSTERS.find((m) => m.id === id) ?? MONSTERS[0]

/* ---------- Quests (simulated escrow) ---------- */

export type QuestId = 'checkin' | 'quiz' | 'battle' | 'triple'

export interface QuestDef {
  id: QuestId
  title: string
  titleVi: string
  desc: string
  xp: number
  reward: number // micro-USDC (6 decimals), simulated
  goal: number
}

const usdc = (v: string): number => Number(parseUsdc(v))

export const QUESTS: QuestDef[] = [
  { id: 'checkin', title: 'Daily Check-in', titleVi: 'Điểm danh hằng ngày', desc: 'Open the arena and check in for the day.', xp: 20, reward: usdc('0.05'), goal: 1 },
  { id: 'quiz', title: 'Arc & USDC Quiz', titleVi: 'Câu đố Arc và USDC', desc: 'Answer 3 of 5 questions correctly.', xp: 40, reward: usdc('0.10'), goal: 1 },
  { id: 'battle', title: 'Monster Hunt', titleVi: 'Săn quái vật', desc: 'Win one battle against any monster.', xp: 60, reward: usdc('0.15'), goal: 1 },
  { id: 'triple', title: 'Triple Victory', titleVi: 'Ba trận thắng', desc: 'Win three battles today.', xp: 90, reward: usdc('0.20'), goal: 3 },
]

export const QUEST_POOL_START = usdc('25')

/* ---------- Quiz ---------- */

export interface QuizQ {
  q: string
  options: string[]
  answer: number
  why: string
}

export const QUIZ_BANK: QuizQ[] = [
  { q: 'On Arc, which asset pays for gas?', options: ['ETH', 'USDC', 'ARC token', 'BTC'], answer: 1, why: 'Arc uses USDC as its native gas token, so fees are quoted in dollars and stay predictable.' },
  { q: 'How many decimals does the USDC ERC-20 interface use?', options: ['6', '8', '12', '18'], answer: 0, why: 'USDC uses 6 decimals, so 1 USDC is 1,000,000 base units.' },
  { q: 'Who issues USDC?', options: ['Circle', 'A random DAO', 'A mining pool', 'A game studio'], answer: 0, why: 'USDC is a dollar stablecoin issued by Circle.' },
  { q: 'What is Arc?', options: ['A browser extension', 'An open Layer-1 blockchain from Circle built for stablecoin finance', 'A hardware wallet', 'A meme coin'], answer: 1, why: 'Arc is an open Layer-1 blockchain from Circle designed for stablecoin payments and finance.' },
  { q: 'What is testnet USDC worth?', options: ['One US dollar', 'Ten dollars', 'Nothing, it is for testing', 'One ETH'], answer: 2, why: 'Testnet tokens have no real-world value. They let you try apps safely.' },
  { q: 'In an escrow quest pool, when are rewards released?', options: ['Before the quest', 'After the quest is completed', 'Never', 'Randomly'], answer: 1, why: 'Escrow holds funds up front and only releases them once the quest conditions are met.' },
  { q: 'What does CCTP do?', options: ['Mints wrapped USDC', 'Burns USDC on one chain and mints native USDC on another', 'Swaps ETH for BTC', 'Freezes wallets'], answer: 1, why: 'CCTP burns USDC on the source chain and mints native USDC on the destination chain.' },
  { q: 'What kind of finality does Arc aim for?', options: ['Hours', 'Minutes', 'Sub-second', 'Never final'], answer: 2, why: 'Arc is built for fast, sub-second finality so payments feel instant.' },
  { q: 'What should you never share with anyone?', options: ['Your public address', 'Your seed phrase', 'Your username', 'Your NFT avatar'], answer: 1, why: 'Your seed phrase controls every wallet it derives. Never share it.' },
  { q: 'Which statement about an Arc address is true?', options: ['It is an EVM address (0x...)', 'It is a phone number', 'It is an email', 'It is a Solana key'], answer: 0, why: 'Arc is EVM compatible, so addresses look like 0x followed by 40 hex characters.' },
]

/* ---------- Rivals ---------- */

export interface Rival {
  name: string
  char: CharId
  xp: number
  earned: number
}

export const RIVALS: Rival[] = [
  { name: 'LunaByte', char: 'fox', xp: 1240, earned: usdc('3.45') },
  { name: 'MinhTri.arc', char: 'panda', xp: 980, earned: usdc('2.9') },
  { name: 'SoraDash', char: 'cat', xp: 760, earned: usdc('2.1') },
  { name: 'BaoBao', char: 'dragon', xp: 520, earned: usdc('1.35') },
  { name: 'NovaOwl', char: 'owl', xp: 310, earned: usdc('0.8') },
  { name: 'Pixel Pip', char: 'robot', xp: 140, earned: usdc('0.35') },
]
