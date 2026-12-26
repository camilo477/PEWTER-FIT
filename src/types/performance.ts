import type { Exercise, Per } from './workout'

export type SetExercise = Extract<Exercise, { sets: number }>
export type MeasurementKind = 'reps' | 'seconds'
export type WeightMode = 'total' | 'dumbbell' | 'body' | 'added' | 'assisted' | 'none'
export type WeightUnit = 'kg' | 'lb'

export interface WeightSettings {
  mode: WeightMode
  unit: WeightUnit
}

export interface SetRecord {
  id: string
  additional: boolean
  completed: boolean
  // undefined permite sugerir un peso. null indica que se dejó sin peso.
  weight?: number | null
  // Repeticiones o segundos según la medición guardada en la sesión.
  amount?: number
}

export interface ExercisePerformance extends WeightSettings {
  date: string
  exerciseId: string
  kind: MeasurementKind
  per?: Per
  sets: SetRecord[]
  updatedAt: string
}

export type SetAction =
  | { type: 'weight'; id: string; value: number | null }
  | { type: 'amount'; id: string; value: number }
  | { type: 'toggle' | 'confirmTime'; id: string; amount: number; weight: number | null }
  | { type: 'add' }
  | { type: 'remove'; id: string; confirmed: boolean }
  | { type: 'settings'; change: Partial<WeightSettings> }

export interface ProgressLoss {
  names?: string[]
  cardio: string[]
  checks: string[]
  sets: string[]
  stopwatch?: string
}
