import type { TimerPreferences } from '../../types/timer'

let audio: AudioContext | undefined

// El navegador solo permite habilitar el audio durante una interacción.
export function enableAudio() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    // La señal visual funciona también sin Web Audio.
  }
}

export function notify({ vibration, sound }: TimerPreferences) {
  try {
    if (vibration) navigator.vibrate?.([160, 80, 160])
  } catch {
    // Algunos dispositivos restringen la vibración.
  }
  if (!sound || audio?.state !== 'running') return
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  const now = audio.currentTime
  tone.frequency.value = 740
  volume.gain.setValueAtTime(0, now)
  volume.gain.linearRampToValueAtTime(0.12, now + 0.015)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
  tone.connect(volume).connect(audio.destination)
  tone.start(now)
  tone.stop(now + 0.33)
}
