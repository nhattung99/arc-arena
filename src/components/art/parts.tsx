export type Mood = 'idle' | 'attack' | 'hurt' | 'win' | 'ko'

const INK = '#1b2552'

export function Eye({ cx, cy, r = 9, mood, side = 'l', color = INK }: { cx: number; cy: number; r?: number; mood: Mood; side?: 'l' | 'r'; color?: string }) {
  if (mood === 'hurt' || mood === 'ko') {
    const d = r * 0.7
    return (
      <path
        d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`}
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
        fill="none"
      />
    )
  }
  if (mood === 'win') {
    return <path d={`M${cx - r} ${cy + 3}Q${cx} ${cy - r * 1.1} ${cx + r} ${cy + 3}`} stroke={color} strokeWidth={3.4} strokeLinecap="round" fill="none" />
  }
  const tilt = side === 'l' ? 1 : -1
  return (
    <g>
      <g className="blink">
        <ellipse cx={cx} cy={cy} rx={r * 0.82} ry={r} fill={color} />
        <circle cx={cx + r * 0.25} cy={cy - r * 0.38} r={r * 0.34} fill="#fff" />
        <circle cx={cx - r * 0.3} cy={cy + r * 0.38} r={r * 0.15} fill="#fff" />
      </g>
      {mood === 'attack' && (
        <path d={`M${cx - r} ${cy - r * 1.25 - tilt * 3}L${cx + r} ${cy - r * 1.25 + tilt * 3}`} stroke={color} strokeWidth={3.6} strokeLinecap="round" />
      )}
    </g>
  )
}

export function Mouth({ cx, cy, w = 9, mood, color = INK }: { cx: number; cy: number; w?: number; mood: Mood; color?: string }) {
  if (mood === 'attack') {
    return <ellipse cx={cx} cy={cy + 3} rx={w * 0.75} ry={w * 0.7} fill="#8b2c3c" stroke={color} strokeWidth={2.4} />
  }
  if (mood === 'hurt') {
    return <path d={`M${cx - w * 0.7} ${cy + 5}Q${cx} ${cy - 4} ${cx + w * 0.7} ${cy + 5}`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />
  }
  if (mood === 'ko') {
    return <path d={`M${cx - w * 0.6} ${cy + 3}L${cx + w * 0.6} ${cy + 3}`} stroke={color} strokeWidth={3} strokeLinecap="round" />
  }
  if (mood === 'win') {
    return <path d={`M${cx - w} ${cy - 1}Q${cx} ${cy + w * 1.6} ${cx + w} ${cy - 1}Z`} fill="#8b2c3c" stroke={color} strokeWidth={2.4} strokeLinejoin="round" />
  }
  return <path d={`M${cx - w} ${cy}Q${cx} ${cy + w * 0.95} ${cx + w} ${cy}`} stroke={color} strokeWidth={3} strokeLinecap="round" fill="none" />
}

export function Blush({ cx, cy, rx = 9, ry = 5.5 }: { cx: number; cy: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#ff7d93" opacity={0.5} />
}

export function Shadow({ w = 60 }: { w?: number }) {
  return <ellipse cx={100} cy={208} rx={w} ry={9} fill="#1b2552" opacity={0.16} />
}

export const OUT = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
export { INK }

export interface ArtProps {
  mood: Mood
}
