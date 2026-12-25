import type { Exercise, Workout } from './types/workout'

const numberFormat = new Intl.NumberFormat('es-ES', { maximumSignificantDigits: 16 })

function quantity(min: number, max: number | undefined, singular: string, plural: string) {
  const value = numberFormat.format(min)
  if (max !== undefined && max !== min) {
    return `${value}–${numberFormat.format(max)} ${plural}`
  }
  return `${value} ${min === 1 ? singular : plural}`
}

export function exerciseDetails(exercise: Exercise) {
  if ('checkOnly' in exercise) return ''
  if ('distanceKm' in exercise) {
    return `${numberFormat.format(exercise.distanceKm)} km`
  }
  if ('minutes' in exercise) {
    return quantity(exercise.minutes, exercise.maxMinutes, 'minuto', 'minutos')
  }

  const target = 'seconds' in exercise
    ? quantity(exercise.seconds, exercise.maxSeconds, 'segundo', 'segundos')
    : quantity(exercise.minReps, exercise.maxReps, 'repetición', 'repeticiones')
  const per = exercise.per === 'side' ? ' por lado' : exercise.per === 'leg' ? ' por pierna' : ''
  return `${exercise.sets} ${exercise.sets === 1 ? 'serie' : 'series'} × ${target}${per}`
}

// Solo las sesiones anteriores a la fase 03B guardan marcas por estiramiento.
export function checkIds(exercise: Exercise) {
  if (exercise.rounds?.length) {
    return exercise.rounds.flatMap((round) => round.stretches.map((stretch) => stretch.id))
  }
  return [exercise.id]
}

export function workoutDetails(workout: Workout) {
  return [workout.location, workout.description].filter(Boolean).join(' · ')
}

// Una plantilla o copia nueva nunca hereda las rondas de una sesión antigua.
export function withoutRounds(workout: Workout) {
  const copy = structuredClone(workout)
  for (const group of copy.groups) {
    for (const exercise of group.exercises) delete exercise.rounds
  }
  return copy
}

export function reconcileProgress(original: Workout, completed: ReadonlySet<string>, draft: Workout) {
  const allowed = new Set(draft.groups.flatMap((group) => group.exercises.flatMap(checkIds)))
  const retained = [...completed].filter((id) => allowed.has(id))
  const lost = new Set([...completed].filter((id) => !allowed.has(id)))

  // Una rutina antigua completada equivale a una sola marca en la copia nueva.
  for (const group of original.groups) {
    for (const exercise of group.exercises) {
      if (!exercise.rounds?.length || !allowed.has(exercise.id)) continue
      const ids = checkIds(exercise)
      if (ids.every((id) => completed.has(id))) {
        retained.push(exercise.id)
        for (const id of ids) lost.delete(id)
      }
    }
  }
  return { retained, lost: [...lost] }
}
