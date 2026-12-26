import { checkIds } from './exercises'
import type { ExercisePerformance, MeasurementKind, SetExercise, SetRecord, WeightMode, WeightSettings } from './types/performance'
import type { Exercise, Workout } from './types/workout'

export const modeLabels: Record<WeightMode, string> = {
  total: 'Peso total',
  dumbbell: 'Peso por mancuerna',
  body: 'Peso corporal',
  added: 'Peso adicional',
  assisted: 'Peso asistido',
  none: 'Sin registro de peso',
}

const defaultModes: Record<string, WeightMode> = {
  'assisted-pull-up': 'assisted',
  'push-up': 'body',
  'dead-bug': 'body',
  'bird-dog': 'body',
  'incline-dumbbell-press': 'dumbbell',
  'dumbbell-press': 'dumbbell',
  'dumbbell-row': 'dumbbell',
  'lateral-raise': 'dumbbell',
  'hammer-curl': 'dumbbell',
  'dumbbell-floor-press': 'dumbbell',
  'dumbbell-curl': 'dumbbell',
  'lying-dumbbell-extension': 'dumbbell',
  'dumbbell-rdl': 'dumbbell',
  'dumbbell-reverse-lunge': 'dumbbell',
  'dumbbell-calf-raise': 'dumbbell',
  'bent-over-dumbbell-row': 'dumbbell',
  'dumbbell-reverse-fly': 'dumbbell',
  'dumbbell-split-squat': 'dumbbell',
  'weighted-glute-bridge': 'added',
  'prone-w': 'body',
  'wall-slide': 'body',
  'self-resisted-curl': 'body',
  'shoulder-taps': 'body',
  'bodyweight-squat': 'body',
  'reverse-lunge': 'body',
  'glute-bridge': 'body',
  'bodyweight-calf-raise': 'body',
  'pike-push-up': 'body',
  'reverse-snow-angel': 'body',
  'close-push-up': 'body',
  'prone-t': 'body',
  'single-leg-bridge': 'body',
  'bridge-walkout': 'body',
  'single-leg-calf-raise': 'body',
}

export function canTrack(exercise: Exercise): exercise is SetExercise {
  return 'sets' in exercise && !exercise.rounds && exercise.category !== 'flexibility' && exercise.category !== 'cardio'
}

export function kindOf(exercise: SetExercise): MeasurementKind {
  return 'seconds' in exercise ? 'seconds' : 'reps'
}

export function defaultSettings(exercise: SetExercise): WeightSettings {
  if (exercise.id === 'suitcase-march') return { mode: 'dumbbell', unit: 'kg' }
  return { mode: 'seconds' in exercise ? 'none' : defaultModes[exercise.id] ?? 'total', unit: 'kg' }
}

export function usesWeight({ mode }: WeightSettings) {
  return mode !== 'none' && mode !== 'body'
}

export function compatible(record: ExercisePerformance, exercise: SetExercise) {
  return record.kind === kindOf(exercise) && record.per === exercise.per
}

export function allDone(record: ExercisePerformance) {
  return record.sets.length > 0 && record.sets.every((set) => set.completed)
}

export function workoutProgress(workout: Workout, completedIds: string[], records: ExercisePerformance[]) {
  const completed = new Set(completedIds)
  let completedSets = 0
  for (const record of records) {
    if (allDone(record)) completed.add(record.exerciseId)
    completedSets += record.sets.filter((set) => set.completed).length
  }
  const exercises = workout.groups.flatMap((group) => group.exercises)
  const count = exercises.filter((exercise) => checkIds(exercise).every((id) => completed.has(id))).length
  return { completed, count, total: exercises.length, completedSets }
}

export function hasValues(set: SetRecord) {
  return set.completed || set.amount !== undefined || set.weight != null
}

export function plannedSets(count: number): SetRecord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `planned-${index + 1}`, completed: false, additional: false,
  }))
}

// Las referencias solo se combinan en la vista. Un check de serie confirma los valores visibles.
export function suggestSets(
  exercise: SetExercise, sets: SetRecord[], settings: WeightSettings, previous?: ExercisePerformance,
) {
  const history = previous?.sets.filter((set) => set.completed) ?? []
  const sameLoad = previous?.mode === settings.mode && previous.unit === settings.unit
  const target = 'seconds' in exercise ? exercise.maxSeconds ?? exercise.seconds : exercise.maxReps
  let lastAmount = target
  let lastWeight: number | null = null
  return sets.map((set, index) => {
    const reference = set.additional ? undefined : history[index]
    const amount = set.amount ?? reference?.amount ?? lastAmount
    const suggestedWeight = reference ? (sameLoad ? reference.weight ?? null : null) : lastWeight
    const weight = !usesWeight(settings) ? null : set.weight === undefined ? suggestedWeight : set.weight
    lastAmount = amount
    lastWeight = weight
    return { set, amount, weight }
  })
}

// Al editar se conservan las series compatibles y las adicionales, incluso sin check general.
export function reconcileSets(records: ExercisePerformance[], workout: Workout, switching = false) {
  const exercises = workout.groups.flatMap((group) => group.exercises).filter(canTrack)
  const removed: ExercisePerformance[] = []
  const resized: ExercisePerformance[] = []
  const lost: string[] = []
  const affected = new Set<string>()
  for (const record of records) {
    const exercise = exercises.find((item) => item.id === record.exerciseId)
    let discarded = record.sets
    if (exercise && compatible(record, exercise)) {
      const planned = record.sets.filter((set) => !set.additional)
      if (planned.length === exercise.sets) continue
      discarded = planned.slice(exercise.sets)
      // Al cambiar de modalidad una serie ya hecha puede quedar fuera del nuevo
      // objetivo. Mantenerla como adicional y recuperar su posición al volver.
      const extra = record.sets.filter((set) => set.additional)
      if (switching) {
        extra.unshift(...discarded.filter(hasValues).map((set) => ({ ...set, additional: true })))
        discarded = []
      }
      const rows = plannedSets(exercise.sets).map((row, index) => {
        if (planned[index]) return planned[index]
        const saved = extra.findIndex((set) => set.id === row.id)
        return saved < 0 ? row : { ...extra.splice(saved, 1)[0]!, additional: false }
      })
      const sets = rows.concat(extra)
      resized.push({ ...record, sets })
    } else {
      removed.push(record)
    }
    for (const set of discarded) {
      // Una corrección en otra pestaña invalida la confirmación anterior.
      if (hasValues(set) || set.additional) {
        affected.add(record.exerciseId)
        lost.push(JSON.stringify([record.exerciseId, set]))
      }
    }
  }
  return { removed, resized, lost, affected }
}
