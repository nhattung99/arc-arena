import { useState, type FormEvent } from 'react'
import { CornerDownLeft, Wand2 } from 'lucide-react'
import { EXAMPLE_COMMANDS } from '@/game/intent'

export interface IntentResult {
  ok: boolean
  message: string
}

export function IntentBar({ onRun }: { onRun: (text: string) => IntentResult }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<IntentResult | null>(null)

  const run = (value: string) => {
    if (!value.trim()) return
    setResult(onRun(value))
    setText('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(text)
  }

  return (
    <section className="card mx-auto mt-4 max-w-6xl p-3 sm:p-4" aria-label="Command bar">
      <form onSubmit={submit} className="flex items-center gap-2">
        <label htmlFor="intent" className="sr-only">Type a command in English or Vietnamese</label>
        <div className="flex min-h-[48px] flex-1 items-center gap-2 rounded-2xl border-[3px] border-ink bg-white px-3 focus-within:ring-4 focus-within:ring-sky/60">
          <Wand2 size={18} className="shrink-0 text-grape" />
          <input
            id="intent"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Try "battle a monster" or "đánh quái"'
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink/40"
          />
        </div>
        <button type="submit" className="btn btn-grape !px-4" aria-label="Run command">
          <span className="hidden sm:inline">Go</span>
          <CornerDownLeft size={16} />
        </button>
      </form>
      <div className="no-scrollbar -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {EXAMPLE_COMMANDS.map((c) => (
          <button key={c.text} type="button" className="chip shrink-0 whitespace-nowrap" onClick={() => run(c.text)}>
            {c.text}
          </button>
        ))}
      </div>
      {result && (
        <p
          role="status"
          className={`anim-pop mt-2 rounded-xl px-3 py-2 text-sm font-semibold text-pretty ${result.ok ? 'bg-mint/30' : 'bg-sun/40'}`}
        >
          {result.message}
        </p>
      )}
    </section>
  )
}
