import { useCallback, useEffect, useRef, useState } from 'react'
import { useAccount } from 'wagmi'
import { QUESTS, type QuestId } from '@/game/data'
import { HINT, parseIntent } from '@/game/intent'
import { GameProvider, useGame } from '@/game/store'
import { shortAddress, usd } from '@/game/format'
import { EscrowProvider, useEscrow } from '@/escrow/EscrowProvider'
import { installSoundListeners, sound } from '@/audio/engine'
import { Header, HudStrip, TabBar, type View } from '@/components/Chrome'
import { IntentBar, type IntentResult } from '@/components/IntentBar'
import { Confetti } from '@/components/ui'
import { Arena } from '@/views/Arena'
import { Battle } from '@/views/Battle'
import { Hero } from '@/views/Hero'
import { Profile } from '@/views/Profile'
import { Quests } from '@/views/Quests'
import { Quiz } from '@/views/Quiz'
import { Ranks } from '@/views/Ranks'
import { Select } from '@/views/Select'

function Clouds() {
  const clouds = [
    { top: '9%', d: 90, s: 1, delay: -10 },
    { top: '22%', d: 120, s: 0.7, delay: -60 },
    { top: '48%', d: 150, s: 0.55, delay: -30 },
  ]
  return (
    <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden>
      {clouds.map((c, i) => (
        <div key={i} className="absolute left-0" style={{ top: c.top, animation: `cloud ${c.d}s linear infinite`, animationDelay: `${c.delay}s`, transform: `scale(${c.s})` }}>
          <div className="relative h-10 w-32 rounded-full bg-white/70">
            <div className="absolute -top-4 left-5 h-12 w-12 rounded-full bg-white/70" />
            <div className="absolute -top-6 left-14 h-14 w-14 rounded-full bg-white/70" />
          </div>
        </div>
      ))}
    </div>
  )
}

function Game({ name }: { name: string }) {
  const { state, derived, dispatch } = useGame()
  const escrow = useEscrow()
  const [view, setView] = useState<View>(state.charId ? 'arena' : 'select')

  const go = useCallback((v: View) => {
    setView(v)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  const clearFx = useCallback(() => dispatch({ type: 'clearFx' }), [dispatch])

  const claimable = QUESTS.filter((q) => state.quests[q.id].status === 'claimable')

  // Reward sounds, driven by real game state changes (never on first render).
  const prev = useRef({
    xp: state.xp,
    fxId: state.fx?.id,
    status: Object.fromEntries(QUESTS.map((q) => [q.id, state.quests[q.id].status])),
  })
  useEffect(() => {
    const p = prev.current
    const questDone = QUESTS.some((q) => p.status[q.id] === 'open' && state.quests[q.id].status === 'claimable')
    const newFx = state.fx && state.fx.id !== p.fxId ? state.fx : null
    if (newFx?.kind === 'levelup') sound.play('levelup')
    else if (questDone) sound.play('quest')
    else if (state.xp > p.xp) sound.play('xp')
    if (newFx?.kind === 'claim') sound.play('claim')
    prev.current = {
      xp: state.xp,
      fxId: state.fx?.id ?? p.fxId,
      status: Object.fromEntries(QUESTS.map((q) => [q.id, state.quests[q.id].status])),
    }
  }, [state.xp, state.quests, state.fx])

  const onQuest = (id: QuestId) => {
    if (id === 'checkin') dispatch({ type: 'checkin' })
    else if (id === 'quiz') go('quiz')
    else go('battle')
  }

  const runIntent = (text: string): IntentResult => {
    const intent = parseIntent(text)
    if (!intent) {
      return { ok: false, message: `I did not catch that. Try: ${HINT}.` }
    }
    switch (intent) {
      case 'battle':
        go('battle')
        return { ok: true, message: 'To battle! Pick a monster. Vào trận thôi!' }
      case 'claim': {
        go('quests')
        if (claimable.length === 0) return { ok: false, message: 'Nothing to claim yet. Complete a quest first.' }
        if (escrow.mode === 'onchain') {
          const next = claimable.find((q) => !escrow.claimedToday(q.id))
          if (escrow.wrongNetwork) return { ok: false, message: 'Switch your wallet to Arc Testnet, then claim again.' }
          if (escrow.paused) return { ok: false, message: 'The pool is paused by its owner. Claims are blocked for now.' }
          if (!next) return { ok: false, message: 'Those rewards were already claimed onchain today.' }
          escrow.claim(next.id)
          return { ok: true, message: `Claiming ${next.title} onchain. Confirm in your wallet. Xác nhận trong ví.` }
        }
        const total = claimable.reduce((s, q) => s + q.reward, 0)
        dispatch({ type: 'claimAll' })
        return { ok: true, message: `Claimed ${claimable.length} reward${claimable.length > 1 ? 's' : ''} (${usd(total)} USDC, simulated). Nhận thưởng thành công!` }
      }
      case 'upgrade':
        go('hero')
        return { ok: true, message: state.points > 0 ? `You have ${state.points} upgrade point${state.points > 1 ? 's' : ''} to spend.` : 'Opening your hero sheet. Level up to earn upgrade points.' }
      case 'checkin':
        go('quests')
        if (state.quests.checkin.status !== 'open') return { ok: false, message: 'You already checked in today. Điểm danh xong rồi!' }
        dispatch({ type: 'checkin' })
        return { ok: true, message: 'Checked in! Your reward is claimable on the quest board.' }
      case 'quiz':
        go('quiz')
        return { ok: true, message: 'Quiz time! Answer 3 of 5 correctly to finish the quest.' }
      case 'leaderboard':
        go('ranks')
        return { ok: true, message: 'Here is the leaderboard. Bảng xếp hạng.' }
      case 'profile':
        go('profile')
        return { ok: true, message: 'Opening your profile and history.' }
      case 'quests':
        go('quests')
        return { ok: true, message: 'Here are today\'s quests.' }
      case 'heroes':
        go('select')
        return { ok: true, message: 'Pick a hero. Your level and XP carry over.' }
      case 'arena':
        go('arena')
        return { ok: true, message: 'Back to the arena.' }
    }
  }

  const needsHero = !derived.character
  const current: View = needsHero ? 'select' : view

  return (
    <div className="relative min-h-dvh pb-16">
      <Clouds />
      <div className="relative z-10">
        <Header />
        {current !== 'select' && (
          <>
            <TabBar view={current} go={go} claimable={claimable.length} />
            <div className="mt-4 px-4">
              <HudStrip name={name} />
            </div>
            <div className="px-4">
              <IntentBar onRun={runIntent} />
            </div>
          </>
        )}

        <main>
          {current === 'select' && (
            <Select
              onPick={(id) => {
                sound.play('select')
                dispatch({ type: 'select', charId: id })
                go('arena')
              }}
            />
          )}
          {current === 'arena' && <Arena go={go} onQuest={onQuest} />}
          {current === 'quests' && <Quests onQuest={onQuest} />}
          {current === 'quiz' && <Quiz go={go} />}
          {current === 'battle' && <Battle go={go} />}
          {current === 'hero' && <Hero go={go} />}
          {current === 'ranks' && <Ranks name={name} />}
          {current === 'profile' && <Profile name={name} />}
        </main>

        <footer className="mx-auto mt-4 max-w-6xl px-4 pb-10 text-center text-xs font-semibold text-ink/55">
          {escrow.mode === 'onchain'
            ? 'Arc Arena on Arc Testnet. Onchain mode: claims are real testnet USDC transfers from the escrow contract. Quest completion is checked by the app.'
            : escrow.configured
              ? 'Arc Arena on Arc Testnet. Simulated mode until a wallet is connected: rewards and claims stay in your browser, with no signature or transaction.'
              : 'Arc Arena preview build on Arc Testnet. Quest Pool, claims and rewards are simulated in your browser. No contract is deployed and no signature or transaction is requested.'}
        </footer>
      </div>
      {state.fx && <Confetti fx={state.fx} onDone={clearFx} />}
    </div>
  )
}

export default function App() {
  const { address } = useAccount()
  useEffect(() => installSoundListeners(), [])
  const who = address ? address.toLowerCase() : 'guest'
  const name = address ? shortAddress(address) : 'Guest Hero'
  return (
    <GameProvider key={who} who={who}>
      <EscrowProvider>
        <Game name={name} />
      </EscrowProvider>
    </GameProvider>
  )
}
