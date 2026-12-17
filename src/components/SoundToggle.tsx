import { Volume2, VolumeX } from 'lucide-react'
import { sound } from '@/audio/engine'
import { useSoundEnabled } from '@/audio/useSound'

/** Sound on/off switch. Always visible in the header, including on the hero-select screen. */
export function SoundToggle() {
  const on = useSoundEnabled()
  const Icon = on ? Volume2 : VolumeX
  return (
    <button
      type="button"
      className={`btn !min-h-[44px] !gap-2 !px-3 ${on ? 'btn-white' : 'btn-sun'}`}
      aria-pressed={on}
      aria-label={on ? 'Sound on. Turn sound off.' : 'Sound off. Turn sound on.'}
      title={on ? 'Music and effects are on. Âm thanh đang bật.' : 'Music and effects are off. Âm thanh đang tắt.'}
      onClick={() => sound.setEnabled(!on)}
    >
      <Icon size={18} aria-hidden />
      <span className="text-xs">{on ? 'Sound On' : 'Sound Off'}</span>
    </button>
  )
}
