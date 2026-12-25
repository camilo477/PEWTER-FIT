import type { Exercise, Stretch } from './types/workout'

function range(min: number, max = min) {
  return min === max ? String(min) : `${min}–${max}`
}

export function exerciseDetails(exercise: Exercise | Stretch) {
  if ('distanceKm' in exercise) {
    return `${exercise.distanceKm.toLocaleString('es-ES')} km`
  }
  if ('minutes' in exercise) {
    const minutes = range(exercise.minutes, 'maxMinutes' in exercise ? exercise.maxMinutes : undefined)
    return `${minutes} ${minutes === '1' ? 'minuto' : 'minutos'}`
  }

  const target = 'seconds' in exercise
    ? `${range(exercise.seconds, exercise.maxSeconds)} segundos`
    : `${range(exercise.minReps, exercise.maxReps)} repeticiones`
  const per = exercise.per === 'side' ? ' por lado' : exercise.per === 'leg' ? ' por pierna' : ''
  return `${exercise.sets} series × ${target}${per}`
}

// La rutina se completa a partir de sus estiramientos, sin guardar un segundo check.
export function checkIds(exercise: Exercise) {
  if ('rounds' in exercise) {
    return exercise.rounds.flatMap((round) => round.stretches.map((stretch) => stretch.id))
  }
  return [exercise.id]
}
