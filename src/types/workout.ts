export interface Exercise {
  id: string
  name: string
  details: string
}

export interface ExerciseGroup {
  id: 'cardio' | 'strength' | 'return' | 'flexibility'
  name: string
  exercises: Exercise[]
}

export interface Workout {
  name: string
  description: string
  groups: ExerciseGroup[]
}
