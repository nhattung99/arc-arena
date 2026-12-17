import { Heart, Shield, Sword, Zap } from 'lucide-react'
import type { Stats } from '@/game/data'

const ROWS = [
  { key: 'hp', label: 'HP', icon: Heart, color: '#ff6b7a', max: 220 },
  { key: 'mp', label: 'MP', icon: Zap, color: '#7cc8ff', max: 110 },
  { key: 'atk', label: 'ATK', icon: Sword, color: '#ff9f5a', max: 40 },
  { key: 'def', label: 'DEF', icon: Shield, color: '#5fe3a1', max: 24 },
] as const

export function StatBars({ stats }: { stats: Stats }) {
  return (
    <ul className="grid gap-1.5">
      {ROWS.map((r) => {
        const Icon = r.icon
        const v = stats[r.key]
        return (
          <li key={r.key} className="flex items-center gap-2">
            <span className="flex w-12 items-center gap-1 text-[11px] font-bold text-ink/70">
              <Icon size={13} style={{ color: r.color }} />
              {r.label}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/10">
              <div className="h-full w-full origin-left rounded-full" style={{ background: r.color, transform: `scaleX(${Math.min(1, v / r.max)})` }} />
            </div>
            <span className="num w-9 text-right text-xs font-bold">{v}</span>
          </li>
        )
      })}
    </ul>
  )
}
