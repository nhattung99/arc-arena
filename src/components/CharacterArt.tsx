import type { CharId, MonsterId } from '@/game/data'
import { BabyDragon, NinjaCat, WiseOwl } from './art/CharsB'
import { FoxMage, MiniRobot, PandaKnight } from './art/CharsA'
import { GrumpyShroom, JellySlime, SpookyBat } from './art/Monsters'
import type { Mood } from './art/parts'

export type { Mood }

const CHAR_ART: Record<CharId, (p: { mood: Mood }) => React.JSX.Element> = {
  panda: PandaKnight,
  fox: FoxMage,
  robot: MiniRobot,
  dragon: BabyDragon,
  cat: NinjaCat,
  owl: WiseOwl,
}

const MONSTER_ART: Record<MonsterId, (p: { mood: Mood }) => React.JSX.Element> = {
  slime: JellySlime,
  bat: SpookyBat,
  shroom: GrumpyShroom,
}

interface Props {
  className?: string
  mood?: Mood
  title?: string
}

export function CharacterArt({ id, mood = 'idle', className, title }: Props & { id: CharId }) {
  const Art = CHAR_ART[id]
  return (
    <svg viewBox="0 0 200 220" className={className} role="img" aria-label={title ?? id} overflow="visible">
      <Art mood={mood} />
    </svg>
  )
}

export function MonsterArt({ id, mood = 'idle', className, title }: Props & { id: MonsterId }) {
  const Art = MONSTER_ART[id]
  return (
    <svg viewBox="0 0 200 220" className={className} role="img" aria-label={title ?? id} overflow="visible">
      <Art mood={mood} />
    </svg>
  )
}
