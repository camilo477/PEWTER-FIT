type Category = 'warmup' | 'cardio' | 'strength' | 'stability' | 'return' | 'flexibility'
type Per = 'side' | 'leg'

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

export type ExerciseDefinition = NamedItem & (
  | { distanceKm: number }
  | { sets: number; minReps: number; maxReps: number; per?: Per }
  | { sets: number; seconds: number; maxSeconds?: number; per?: Per }
  | { minutes: number; maxMinutes?: number }
  | { minutes: number; rounds: StretchRound[] }
)

export type Exercise = ExerciseDefinition & {
  category: Category
  order: number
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

export interface WorkoutSession {
  date: string
  workoutId: string
  workoutSnapshot: Workout
  completedIds: string[]
  createdAt: string
  updatedAt: string
}
