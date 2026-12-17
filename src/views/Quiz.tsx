import { useMemo, useState } from 'react'
import { ArrowRight, Check, Lightbulb, X } from 'lucide-react'
import { QUIZ_BANK, type QuizQ } from '@/game/data'
import { useGame } from '@/game/store'
import { CharacterArt, type Mood } from '@/components/CharacterArt'
import type { View } from '@/components/Chrome'

const TOTAL = 5
const LETTERS = ['A', 'B', 'C', 'D']

function pick(): QuizQ[] {
  const copy = [...QUIZ_BANK]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, TOTAL)
}

export function Quiz({ go }: { go: (v: View) => void }) {
  const { state, derived, dispatch } = useGame()
  const [run, setRun] = useState(0)
  const questions = useMemo(() => {
    void run
    return pick()
  }, [run])
  const [i, setI] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [practice, setPractice] = useState(state.quests.quiz.status !== 'open')
  const q = questions[i]
  const revealed = chosen !== null
  const right = revealed && chosen === q.answer
  const mood: Mood = finished ? (score >= 3 ? 'win' : 'hurt') : revealed ? (right ? 'win' : 'hurt') : 'idle'

  const answer = (n: number) => {
    if (revealed) return
    setChosen(n)
    if (n === q.answer) setScore((s) => s + 1)
  }

  const next = () => {
    if (i + 1 >= TOTAL) {
      dispatch({ type: 'quizDone', correct: score, total: TOTAL })
      setFinished(true)
      return
    }
    setI(i + 1)
    setChosen(null)
  }

  const again = () => {
    setPractice(state.quests.quiz.status !== 'open')
    setRun((r) => r + 1)
    setI(0)
    setChosen(null)
    setScore(0)
    setFinished(false)
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-5 px-4 pb-16 pt-5 md:grid-cols-[1fr_220px]">
      <section className="card p-4 sm:p-6" aria-label="Quiz">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="label-caps">Arc & USDC quiz</p>
            <p className="text-xs font-semibold text-ink/55">Câu đố Arc và USDC</p>
          </div>
          <div className="flex gap-1.5" aria-label={`Question ${Math.min(i + 1, TOTAL)} of ${TOTAL}`}>
            {Array.from({ length: TOTAL }, (_, n) => (
              <span key={n} className={`h-3 w-7 rounded-full border-2 border-ink ${n < i || finished ? 'bg-mint' : n === i ? 'bg-sun' : 'bg-white'}`} />
            ))}
          </div>
        </div>

        {practice && !finished && (
          <p className="mb-3 rounded-xl bg-sun/40 px-3 py-2 text-xs font-semibold">Quiz quest already done today. This run is practice, no extra XP.</p>
        )}

        {!finished ? (
          <>
            <h2 className="font-display text-2xl font-bold text-balance" style={{ letterSpacing: '-0.02em' }}>{q.q}</h2>
            <ul className="mt-4 grid gap-2.5">
              {q.options.map((o, n) => {
                const isAnswer = revealed && n === q.answer
                const isWrong = revealed && n === chosen && n !== q.answer
                return (
                  <li key={o}>
                    <button
                      type="button"
                      onClick={() => answer(n)}
                      disabled={revealed}
                      className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-[3px] px-3 py-2 text-left text-sm font-semibold transition disabled:cursor-default ${
                        isAnswer ? 'border-ink bg-mint' : isWrong ? 'border-ink bg-coral/80 text-white' : 'border-ink/20 bg-white hover:border-ink'
                      }`}
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 border-ink bg-white font-display text-xs font-bold text-ink">{LETTERS[n]}</span>
                      <span className="flex-1 text-pretty">{o}</span>
                      {isAnswer && <Check size={18} />}
                      {isWrong && <X size={18} />}
                    </button>
                  </li>
                )
              })}
            </ul>
            {revealed && (
              <div className="anim-pop mt-4 rounded-2xl border-2 border-ink/15 bg-sky/20 p-3">
                <p className="flex items-center gap-1.5 font-display text-sm font-bold">
                  <Lightbulb size={16} /> {right ? 'Correct!' : 'Not quite.'}
                </p>
                <p className="mt-1 text-sm text-ink/80 text-pretty">{q.why}</p>
                <button type="button" className="btn btn-sun mt-3 w-full sm:w-auto" onClick={next}>
                  {i + 1 >= TOTAL ? 'See results' : 'Next question'} <ArrowRight size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="anim-pop text-center">
            <p className="label-caps">Your score</p>
            <p className="num font-display text-6xl font-bold" style={{ letterSpacing: '-0.04em' }}>{score}/{TOTAL}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink/70 text-pretty">
              {practice
                ? 'Practice complete.'
                : score >= 3
                  ? 'Quest complete! Your reward is now claimable on the quest board.'
                  : 'You need 3 correct answers to complete the quest. Give it another go.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-white" onClick={again}>Play again</button>
              <button type="button" className="btn btn-mint" onClick={() => go('quests')}>Back to quests</button>
            </div>
          </div>
        )}
      </section>

      <aside className="card hidden place-items-center overflow-hidden p-3 md:grid" style={{ background: derived.character?.soft }}>
        {derived.character && <CharacterArt id={derived.character.id} mood={mood} className={`h-52 w-52 ${mood === 'win' ? 'anim-win' : mood === 'hurt' ? 'anim-hurt' : 'anim-idle'}`} title={derived.character.name} />}
      </aside>
    </div>
  )
}
