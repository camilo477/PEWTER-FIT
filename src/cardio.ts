import { formatDuration } from './stopwatch'
import type { Exercise, Workout } from './types/workout'

export type Activity = 'walking' | 'running'
export interface CardioResult {
  id: string
  date: string
  exerciseId: string
  activityType: Activity
  distanceMeters: number
  durationMs: number
  startedAt?: number
  finishedAt?: number
}
export interface CardioRecord extends CardioResult {
  source: 'gps' | 'manual'
  createdAt: string
  updatedAt: string
}

export function canRecordCardio(exercise: Exercise) {
  return (exercise.category === 'cardio' || exercise.category === 'return') &&
    !exercise.rounds && !('sets' in exercise)
}

export function includesCardio(workout: Workout, id: string) {
  return workout.groups.some((group) => group.exercises.some((item) => item.id === id && canRecordCardio(item)))
}

export function initialActivity(exercise: Exercise): Activity {
  return ['jog-to-gym', 'easy-jog'].includes(exercise.id) || /trot|corr/i.test(exercise.name) ? 'running' : 'walking'
}

export function distanceText(meters: number) {
  return (meters / 1000).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' km'
}

export function durationText(ms: number) {
  const duration = formatDuration(ms)
  return ms < 3600000 ? duration.slice(3) : duration
}

export function paceText(meters: number, ms: number) {
  if (meters < 10 || ms <= 0) return '—'
  const seconds = Math.round(ms / meters)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min/km`
}
