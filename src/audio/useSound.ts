import { useSyncExternalStore } from 'react'
import { sound } from './engine'

/** Current sound preference, kept in sync with the audio engine and localStorage. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(sound.subscribe, sound.getEnabled, () => true)
}
