/**
 * Arc Arena audio. Everything is generated with the WebAudio API: no audio files, no samples.
 *
 * Rules this module keeps:
 * - No AudioContext is created or resumed until the player's first interaction (`unlock()`).
 * - Music and effects stop at once when sound is turned off, and music also pauses with the tab.
 * - Nothing here throws: if WebAudio is missing or blocked, calls quietly do nothing.
 */

export type SfxName =
  | 'click'
  | 'select'
  | 'attack'
  | 'foeAttack'
  | 'skill'
  | 'ultimate'
  | 'hit'
  | 'heal'
  | 'defend'
  | 'win'
  | 'lose'
  | 'xp'
  | 'levelup'
  | 'claim'
  | 'quest'

const STORAGE_KEY = 'arc-arena:sound'

/** Big moments. Small rewards (xp, quest, claim) wait for these to finish so they never pile up. */
const MAJOR = new Set<SfxName>(['win', 'lose', 'ultimate', 'levelup'])
const MINOR = new Set<SfxName>(['xp', 'quest', 'claim'])
const MAJOR_HOLD_MS = 1100

type Ctor = typeof AudioContext

const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12)

/* ---------- Original tune: 8 bars, 4/4, D minor / F major colours, 92 BPM ---------- */

const BPM = 92
const BEAT = 60 / BPM
const BARS = 8
const LOOP_SECONDS = BARS * 4 * BEAT

/** Triads (MIDI) per bar: Dm, Bb, F, C, Dm, Bb, C, F. */
const CHORDS: number[][] = [
  [62, 65, 69],
  [58, 62, 65],
  [60, 65, 69],
  [60, 64, 67],
  [62, 65, 69],
  [58, 62, 65],
  [60, 64, 67],
  [60, 65, 69],
]
const ARP_ORDER = [0, 1, 2, 1, 2, 1, 0, 1]

/** Lead melody as [midi, startBeatInBar, lengthInBeats]. */
const MELODY: [number, number, number][][] = [
  [[74, 0, 1.5], [77, 1.5, 0.5], [76, 2, 1], [74, 3, 1]],
  [[74, 0, 1], [72, 1, 1], [70, 2, 2]],
  [[69, 0, 1], [72, 1, 1], [77, 2, 2]],
  [[76, 0, 1.5], [74, 1.5, 0.5], [72, 2, 2]],
  [[74, 0, 1], [77, 1, 1], [81, 2, 1.5], [79, 3.5, 0.5]],
  [[77, 0, 1], [74, 1, 1], [70, 2, 2]],
  [[72, 0, 1], [76, 1, 1], [79, 2, 1], [76, 3, 1]],
  [[77, 0, 2], [72, 2, 2]],
]

class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private sfxBus: GainNode | null = null
  private musicBus: GainNode | null = null
  private noise: AudioBuffer | null = null

  private enabled = readPref()
  private unlocked = false
  private listeners = new Set<() => void>()

  private musicOn = false
  private musicGen = 0
  private musicTimers = new Set<number>()
  private musicNodes = new Set<OscillatorNode>()
  private loopBuses = new Set<GainNode>()
  private sfxNodes = new Set<AudioScheduledSourceNode>()

  private lastSpecificAt = 0
  private lastMajorAt = 0

  /* ---------- state for React ---------- */

  getEnabled = (): boolean => this.enabled

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private emit(): void {
    for (const fn of this.listeners) fn()
  }

  /* ---------- lifecycle ---------- */

  /** Call from a real user interaction. Creates and resumes the AudioContext, then starts music if enabled. */
  unlock(): void {
    this.unlocked = true
    if (!this.ensureContext()) return
    this.resumeThen(() => {
      if (this.enabled) this.startMusic()
    })
  }

  setEnabled(value: boolean): void {
    if (value === this.enabled) return
    this.enabled = value
    try {
      localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
    } catch {
      /* storage unavailable: the choice lasts for this visit only */
    }
    if (value) {
      this.unlock()
      this.setMaster(1)
    } else {
      this.setMaster(0)
      this.stopMusic()
      this.stopAllSfx()
    }
    this.emit()
  }

  /** Pause when the tab is hidden, resume when it is visible again (only if sound is on). */
  onVisibilityChange(hidden: boolean): void {
    const ctx = this.ctx
    if (!ctx) return
    if (hidden) {
      this.stopMusic()
      void ctx.suspend().catch(() => undefined)
    } else if (this.enabled && this.unlocked) {
      this.resumeThen(() => this.startMusic())
    }
  }

  /** True when a specific effect just played, so the generic button click can stay quiet. */
  specificJustPlayed(withinMs = 100): boolean {
    return performance.now() - this.lastSpecificAt < withinMs
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx
    try {
      const Ctx: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext
      if (!Ctx) return null
      const ctx = new Ctx()
      const master = ctx.createGain()
      master.gain.value = this.enabled ? 1 : 0
      master.connect(ctx.destination)
      const sfx = ctx.createGain()
      sfx.gain.value = 0.55
      sfx.connect(master)
      const music = ctx.createGain()
      music.gain.value = 0.2
      music.connect(master)
      this.ctx = ctx
      this.master = master
      this.sfxBus = sfx
      this.musicBus = music
      return ctx
    } catch {
      return null
    }
  }

  private resumeThen(fn: () => void): void {
    const ctx = this.ctx
    if (!ctx) return
    if (ctx.state === 'running') {
      fn()
      return
    }
    ctx.resume().then(fn).catch(() => undefined)
  }

  private setMaster(value: number): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    try {
      this.master.gain.cancelScheduledValues(ctx.currentTime)
      this.master.gain.setValueAtTime(value, ctx.currentTime)
    } catch {
      /* ignore */
    }
  }

  /* ---------- music ---------- */

  startMusic(): void {
    const ctx = this.ctx
    if (!ctx || !this.enabled || !this.unlocked || this.musicOn || ctx.state !== 'running') return
    this.musicOn = true
    this.musicGen += 1
    this.scheduleLoop(this.musicGen, ctx.currentTime + 0.12)
  }

  stopMusic(): void {
    this.musicOn = false
    this.musicGen += 1
    for (const t of this.musicTimers) window.clearTimeout(t)
    this.musicTimers.clear()
    for (const osc of this.musicNodes) {
      try {
        osc.stop()
      } catch {
        /* already stopped */
      }
    }
    this.musicNodes.clear()
    for (const bus of this.loopBuses) {
      try {
        bus.disconnect()
      } catch {
        /* ignore */
      }
    }
    this.loopBuses.clear()
  }

  private later(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.musicTimers.delete(id)
      fn()
    }, ms)
    this.musicTimers.add(id)
  }

  private scheduleLoop(gen: number, startAt: number): void {
    const ctx = this.ctx
    const out = this.musicBus
    if (!ctx || !out || gen !== this.musicGen || !this.musicOn) return

    const bus = ctx.createGain()
    bus.connect(out)
    this.loopBuses.add(bus)

    for (let bar = 0; bar < BARS; bar += 1) {
      const t0 = startAt + bar * 4 * BEAT
      const chord = CHORDS[bar]
      // soft triangle arpeggio, eighth notes
      for (let i = 0; i < 8; i += 1) {
        this.note(bus, 'triangle', midiToHz(chord[ARP_ORDER[i]] + 12), t0 + i * 0.5 * BEAT, 0.42 * BEAT, 0.1)
      }
      // gentle bass on beats 1 and 3
      this.note(bus, 'triangle', midiToHz(chord[0] - 24), t0, 1.8 * BEAT, 0.16)
      this.note(bus, 'triangle', midiToHz(chord[0] - 24), t0 + 2 * BEAT, 1.8 * BEAT, 0.13)
      // lead melody, quiet square
      for (const [m, at, len] of MELODY[bar]) {
        this.note(bus, 'square', midiToHz(m), t0 + at * BEAT, len * BEAT * 0.92, 0.045)
      }
    }

    // queue the next pass shortly before this one ends, then free this pass's nodes
    const untilNext = Math.max(0, (startAt + LOOP_SECONDS - ctx.currentTime - 0.6) * 1000)
    this.later(() => this.scheduleLoop(gen, startAt + LOOP_SECONDS), untilNext)
    const untilFree = Math.max(0, (startAt + LOOP_SECONDS - ctx.currentTime + 1.2) * 1000)
    this.later(() => {
      try {
        bus.disconnect()
      } catch {
        /* ignore */
      }
      this.loopBuses.delete(bus)
    }, untilFree)
  }

  private note(dest: AudioNode, type: OscillatorType, hz: number, at: number, dur: number, gain: number): void {
    const ctx = this.ctx
    if (!ctx) return
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.value = hz
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(gain, at + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.05, dur))
    osc.connect(g)
    g.connect(dest)
    osc.start(at)
    osc.stop(at + dur + 0.05)
    this.musicNodes.add(osc)
    osc.onended = () => {
      this.musicNodes.delete(osc)
      try {
        osc.disconnect()
        g.disconnect()
      } catch {
        /* ignore */
      }
    }
  }

  /* ---------- effects ---------- */

  play(name: SfxName): void {
    if (!this.enabled || !this.unlocked) return
    const ctx = this.ensureContext()
    if (!ctx) return
    const now = performance.now()
    if (name !== 'click') this.lastSpecificAt = now
    let wait = 0
    if (MINOR.has(name)) wait = Math.max(0, this.lastMajorAt + MAJOR_HOLD_MS - now)
    if (MAJOR.has(name)) this.lastMajorAt = now
    const run = () => this.resumeThen(() => this.safeVoice(name))
    if (wait > 0) window.setTimeout(run, wait)
    else run()
  }

  private safeVoice(name: SfxName): void {
    if (!this.enabled) return
    try {
      this.voice(name)
    } catch {
      /* sound must never break the game */
    }
  }

  private stopAllSfx(): void {
    for (const n of this.sfxNodes) {
      try {
        n.stop()
      } catch {
        /* already stopped */
      }
    }
    this.sfxNodes.clear()
  }

  private tone(o: { type: OscillatorType; f0: number; f1?: number; at?: number; dur: number; gain: number; attack?: number }): void {
    const ctx = this.ctx
    const dest = this.sfxBus
    if (!ctx || !dest) return
    const t = ctx.currentTime + (o.at ?? 0)
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = o.type
    osc.frequency.setValueAtTime(o.f0, t)
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(o.gain, t + (o.attack ?? 0.008))
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur)
    osc.connect(g)
    g.connect(dest)
    osc.start(t)
    osc.stop(t + o.dur + 0.05)
    this.sfxNodes.add(osc)
    osc.onended = () => {
      this.sfxNodes.delete(osc)
      try {
        osc.disconnect()
        g.disconnect()
      } catch {
        /* ignore */
      }
    }
  }

  private burst(o: { f0: number; f1: number; at?: number; dur: number; gain: number; q?: number }): void {
    const ctx = this.ctx
    const dest = this.sfxBus
    if (!ctx || !dest) return
    if (!this.noise) {
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
      this.noise = buf
    }
    const t = ctx.currentTime + (o.at ?? 0)
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = o.q ?? 1.2
    filter.frequency.setValueAtTime(o.f0, t)
    filter.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(o.gain, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur)
    src.connect(filter)
    filter.connect(g)
    g.connect(dest)
    src.start(t)
    src.stop(t + o.dur + 0.05)
    this.sfxNodes.add(src)
    src.onended = () => {
      this.sfxNodes.delete(src)
      try {
        src.disconnect()
        filter.disconnect()
        g.disconnect()
      } catch {
        /* ignore */
      }
    }
  }

  private voice(name: SfxName): void {
    switch (name) {
      case 'click':
        this.tone({ type: 'triangle', f0: 760, f1: 520, dur: 0.07, gain: 0.2 })
        break
      case 'select': {
        ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ type: 'triangle', f0: f, at: i * 0.085, dur: 0.24, gain: 0.24 }))
        this.tone({ type: 'sine', f0: 2093, at: 0.3, dur: 0.35, gain: 0.07 })
        break
      }
      case 'attack':
        this.burst({ f0: 2000, f1: 380, dur: 0.18, gain: 0.4 })
        this.tone({ type: 'sawtooth', f0: 320, f1: 120, dur: 0.14, gain: 0.1 })
        break
      case 'foeAttack':
        this.burst({ f0: 900, f1: 200, dur: 0.22, gain: 0.34 })
        this.tone({ type: 'square', f0: 160, f1: 70, dur: 0.2, gain: 0.1 })
        break
      case 'skill':
        this.tone({ type: 'triangle', f0: 420, f1: 1250, dur: 0.34, gain: 0.26 })
        this.tone({ type: 'sine', f0: 840, f1: 2500, dur: 0.34, gain: 0.08 })
        ;[1318.5, 1568, 2093].forEach((f, i) => this.tone({ type: 'sine', f0: f, at: 0.3 + i * 0.06, dur: 0.22, gain: 0.1 }))
        break
      case 'ultimate':
        this.tone({ type: 'sine', f0: 95, f1: 42, dur: 0.7, gain: 0.45 })
        this.tone({ type: 'triangle', f0: 200, f1: 1800, dur: 0.6, gain: 0.24 })
        this.burst({ f0: 300, f1: 3200, dur: 0.55, gain: 0.22 })
        ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => this.tone({ type: 'square', f0: f, at: 0.4, dur: 0.55, gain: 0.05 }))
        break
      case 'hit':
        this.burst({ f0: 700, f1: 140, dur: 0.15, gain: 0.42 })
        this.tone({ type: 'sawtooth', f0: 210, f1: 60, dur: 0.2, gain: 0.2 })
        break
      case 'heal':
        ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ type: 'sine', f0: f, at: i * 0.08, dur: 0.3, gain: 0.2 }))
        break
      case 'defend':
        this.tone({ type: 'square', f0: 330, f1: 880, dur: 0.07, gain: 0.1 })
        this.tone({ type: 'triangle', f0: 1760, f1: 1500, at: 0.05, dur: 0.22, gain: 0.14 })
        break
      case 'win': {
        ;[523.25, 659.25, 783.99].forEach((f, i) => {
          this.tone({ type: 'triangle', f0: f, at: i * 0.13, dur: 0.16, gain: 0.26 })
          this.tone({ type: 'square', f0: f, at: i * 0.13, dur: 0.16, gain: 0.05 })
        })
        ;[1046.5, 1318.5, 783.99].forEach((f) => this.tone({ type: 'triangle', f0: f, at: 0.42, dur: 0.8, gain: 0.16 }))
        this.tone({ type: 'sine', f0: 2093, at: 0.6, dur: 0.5, gain: 0.06 })
        break
      }
      case 'lose':
        ;[392, 349.23, 329.63].forEach((f, i) => this.tone({ type: 'triangle', f0: f, at: i * 0.24, dur: 0.3, gain: 0.26 }))
        this.tone({ type: 'triangle', f0: 261.63, at: 0.74, dur: 0.8, gain: 0.26 })
        this.tone({ type: 'sawtooth', f0: 130, f1: 62, at: 0.74, dur: 0.8, gain: 0.07 })
        break
      case 'xp':
        this.tone({ type: 'sine', f0: 880, dur: 0.14, gain: 0.2 })
        this.tone({ type: 'sine', f0: 1318.5, at: 0.07, dur: 0.22, gain: 0.2 })
        break
      case 'levelup':
        ;[523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => this.tone({ type: 'triangle', f0: f, at: i * 0.07, dur: 0.3, gain: 0.22 }))
        this.tone({ type: 'sine', f0: 2093, at: 0.45, dur: 0.6, gain: 0.08 })
        break
      case 'claim':
        this.tone({ type: 'square', f0: 987.77, dur: 0.08, gain: 0.12 })
        this.tone({ type: 'square', f0: 1318.5, at: 0.08, dur: 0.42, gain: 0.12 })
        this.tone({ type: 'triangle', f0: 1975, at: 0.12, dur: 0.4, gain: 0.07 })
        this.tone({ type: 'triangle', f0: 659.25, at: 0.08, dur: 0.4, gain: 0.1 })
        break
      case 'quest':
        ;[659.25, 830.61, 987.77].forEach((f, i) => this.tone({ type: 'triangle', f0: f, at: i * 0.08, dur: 0.14, gain: 0.22 }))
        this.tone({ type: 'triangle', f0: 1318.5, at: 0.26, dur: 0.45, gain: 0.22 })
        break
    }
  }
}

function readPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

export const sound = new SoundEngine()

/**
 * Wires the page-level listeners: first-interaction unlock, a quiet UI click for buttons,
 * and pause/resume with tab visibility. Returns a cleanup function.
 */
export function installSoundListeners(): () => void {
  const unlockEvents = ['pointerdown', 'keydown', 'click'] as const
  let unlocked = false
  const unlock = () => {
    if (unlocked) return
    unlocked = true
    for (const ev of unlockEvents) window.removeEventListener(ev, unlock, true)
    sound.unlock()
  }
  for (const ev of unlockEvents) window.addEventListener(ev, unlock, { capture: true, passive: true })

  const onClick = (e: MouseEvent) => {
    const target = e.target instanceof Element ? e.target.closest('button') : null
    if (!target || target.disabled || target.dataset.sfx === 'none') return
    // a specific effect (hero pick, attack, claim...) already covers this press
    if (sound.specificJustPlayed()) return
    sound.play('click')
  }
  document.addEventListener('click', onClick)

  const onVisibility = () => sound.onVisibilityChange(document.hidden)
  document.addEventListener('visibilitychange', onVisibility)

  return () => {
    for (const ev of unlockEvents) window.removeEventListener(ev, unlock, true)
    document.removeEventListener('click', onClick)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
