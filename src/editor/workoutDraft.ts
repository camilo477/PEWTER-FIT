import { withoutRounds } from '../exercises'
import type { Category, Exercise, ExerciseGroup, Workout } from '../types/workout'
import { categories, categoryNames, fieldsFor, validateFields } from './exerciseForm'

export function replaceGroup(groups: ExerciseGroup[], id: Category, exercises: Exercise[]) {
  const next = groups.filter((group) => group.id !== id)
  if (exercises.length) {
    next.push({
      id,
      name: categoryNames[id],
      exercises: exercises.map((exercise, index) => ({ ...exercise, order: index + 1 })),
    })
  }
  return next.sort((a, b) => categories.indexOf(a.id) - categories.indexOf(b.id))
}

export function removeExercise(groups: ExerciseGroup[], exercise: Exercise) {
  const group = groups.find((item) => item.id === exercise.category)!
  return replaceGroup(groups, group.id, group.exercises.filter((item) => item.id !== exercise.id))
}

export function applyExercise(groups: ExerciseGroup[], next: Exercise, original?: Exercise) {
  const target = groups.find((group) => group.id === next.category)?.exercises ?? []
  if (original?.category === next.category) {
    return replaceGroup(groups, next.category, target.map((item) => item.id === next.id ? next : item))
  }

  const remaining = original ? removeExercise(groups, original) : groups
  return replaceGroup(remaining, next.category, [...target, next])
}

export function copyWorkout(source: Workout, weekday: Workout['weekday']): Workout {
  return { ...withoutRounds(source), id: crypto.randomUUID(), weekday }
}

export function restDay(weekday: Workout['weekday']): Workout {
  return {
    id: crypto.randomUUID(), weekday, name: 'Día de descanso',
    description: 'Hoy no tienes ejercicios programados', location: null, isRest: true, groups: [],
  }
}

export function editableValues(workout: Workout) {
  const { id, weekday, name, location, description, isRest, groups } = workout
  return JSON.stringify({
    id, weekday, name, location, description, isRest,
    groups: groups.map((group) => group.exercises.map((exercise) => [
      exercise.id, exercise.order, fieldsFor(group.id, exercise),
    ])),
  })
}

export function draftError({ name, isRest, groups }: Workout) {
  if (!name.trim()) return 'Escribe un nombre para el entrenamiento.'
  if (isRest) return groups.length ? 'Un descanso debe quedar sin ejercicios.' : undefined
  if (!groups.some((group) => group.exercises.length)) return 'Agrega tu primer ejercicio.'
  for (const group of groups) {
    for (const exercise of group.exercises) {
      const errors = validateFields(fieldsFor(group.id, exercise))
      if (Object.keys(errors).length) return `Revisa los datos de ${exercise.name}.`
    }
  }
}
