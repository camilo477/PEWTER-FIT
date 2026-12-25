import type { Category, Exercise, ExerciseGroup } from '../types/workout'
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

export function draftError(groups: ExerciseGroup[]) {
  if (!groups.length) return 'Conserva al menos un ejercicio en el entrenamiento.'
  for (const group of groups) {
    for (const exercise of group.exercises) {
      const errors = validateFields(fieldsFor(group.id, exercise))
      if (Object.keys(errors).length) return `Revisa los datos de ${exercise.name}.`
    }
  }
}
