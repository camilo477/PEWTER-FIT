export type Category = 'warmup' | 'cardio' | 'strength' | 'stability' | 'return' | 'flexibility'
export type Per = 'side' | 'leg'
export type WorkoutMode = 'gym' | 'dumbbells' | 'bodyweight'

interface NamedItem {
  id: string
  name: string
}

export interface Stretch extends NamedItem {
  category: 'flexibility'
  order: number
  minutes: number
}

export interface StretchRound extends NamedItem {
  stretches: Stretch[]
}

export type Measurement =
  | { distanceKm: number }
  | { sets: number; minReps: number; maxReps: number; per?: Per }
  | { sets: number; seconds: number; maxSeconds?: number; per?: Per }
  | { minutes: number; maxMinutes?: number }
  | { checkOnly: true }

export type ExerciseDefinition = NamedItem & Measurement

export type Exercise = ExerciseDefinition & {
  category: Category
  order: number
  // Una sesión antigua conserva sus marcas aunque cambie la medición.
  rounds?: StretchRound[]
}

export interface ExerciseGroup {
  id: Category
  name: string
  exercises: Exercise[]
}

export interface Workout extends NamedItem {
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6
  location: string | null
  description: string
  groups: ExerciseGroup[]
  isRest: boolean
}

export type WorkoutStopwatch = {
  startedAt: number
  // Tiempo acumulado de los tramos ya cerrados, sin pausas.
  elapsedMs: number
} & (
  | { status: 'running'; resumedAt: number }
  | { status: 'paused'; pausedAt: number }
  | { status: 'finished'; finishedAt: number }
)

export interface WorkoutSession {
  date: string
  workoutId: string
  workoutSnapshot: Workout
  // Sin este campo se usa la modalidad semanal, también en las sesiones de 1.0.0.
  alternative?: WorkoutMode
  otherWorkouts?: Partial<Record<WorkoutMode, Workout>>
  // Solo marcas manuales. La finalización por series se calcula al leer la fecha.
  completedIds: string[]
  stopwatch?: WorkoutStopwatch
  // Solo al recuperar expresamente la rutina habitual sin progreso.
  followsTemplate?: true
  createdAt: string
  updatedAt: string
}

export interface WorkoutTemplateVersion {
  weekday: Workout['weekday']
  effectiveFrom: string
  workout: Workout
  createdAt: string
  updatedAt: string
}

export interface WeeklyPlan {
  alternative?: WorkoutMode
  original: Workout
  usual: Workout
  nextEffectiveFrom?: string
}
