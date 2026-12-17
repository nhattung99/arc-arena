import { useEffect, useMemo, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import type { Fx } from '@/game/store'

export function Bar({ value, max, color, label, text, height = 14 }: { value: number; max: number; color: string; label?: string; text?: string; height?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  return (
    <div className="w-full">
      {(label || text) && (
        <div className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-ink">
          <span className="label-caps !text-ink/70">{label}</span>
          <span className="num">{text ?? `${Math.round(value)}/${Math.round(max)}`}</span>
        </div>
      )}
      <div className="overflow-hidden rounded-full border-2 border-ink bg-ink/10" style={{ height }}>
        <div
          className="h-full w-full origin-left rounded-full transition-transform duration-500 ease-out"
          style={{ background: color, transform: `scaleX(${pct})` }}
        />
      </div>
    </div>
  )
}

export function SectionTitle({ title, vi, right }: { title: string; vi?: string; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-2xl font-bold text-balance text-ink" style={{ letterSpacing: '-0.02em' }}>{title}</h2>
        {vi && <p className="text-xs font-semibold text-ink/55">{vi}</p>}
      </div>
      {right}
    </div>
  )
}

const COLORS = ['#ffd25e', '#ff6b7a', '#5fe3a1', '#7cc8ff', '#a58bff', '#ff9f5a']

export function Confetti({ fx, onDone }: { fx: Fx; onDone: () => void }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        x: `${(Math.random() - 0.5) * 220}px`,
        r: `${(Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720)}deg`,
        d: `${1.8 + Math.random() * 1.6}s`,
        delay: `${Math.random() * 0.35}s`,
        color: COLORS[i % COLORS.length],
        w: 6 + Math.random() * 7,
        round: Math.random() > 0.6,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fx.id],
  )

  useEffect(() => {
    const t = setTimeout(onDone, 3200)
    return () => clearTimeout(t)
  }, [fx.id, onDone])

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-live="polite">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.w * (p.round ? 1 : 1.7),
              background: p.color,
              borderRadius: p.round ? '50%' : 2,
              animationDelay: p.delay,
              '--x': p.x,
              '--r': p.r,
              '--d': p.d,
            } as React.CSSProperties
          }
        />
      ))}
      <div className="absolute inset-x-0 top-[18%] flex justify-center">
        <div className="anim-pop card flex items-center gap-2 bg-sun px-5 py-3 font-display text-xl font-bold text-ink">
          <Sparkles size={22} />
          {fx.label}
        </div>
      </div>
    </div>
  )
}
