import type { Per } from './workout'

export interface TimerPreferences {
  automatic: boolean
  vibration: boolean
  sound: boolean
}

interface Origin {
  date: string
  exerciseId: string
  name: string
}

export type ExerciseTimer = Origin & (
  | { kind: 'duration' }
  | { kind: 'set'; setId: string; number: number; weight: number | null; per?: Per; otherSide?: boolean }
)

export type Timer = (ExerciseTimer | (Origin & { kind: 'rest' })) & {
  id: string
  durationMs: number
  status: 'running' | 'paused' | 'finished'
  endsAt: number
  // Solo se congela el tiempo al pausar o finalizar antes de tiempo.
  remainingMs: number
}

export type SetTimer = Extract<Timer, { kind: 'set' }>
export type TimerCommand = 'pause' | 'resume' | 'restart' | 'repeat' | 'cancel' | 'finish' | 'add' | 'subtract' | 'expire'
