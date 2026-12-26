import type { ExerciseDefinition, ExerciseGroup, Workout } from '../types/workout'

export function group(
  id: ExerciseGroup['id'],
  name: string,
  exercises: ExerciseDefinition[],
): ExerciseGroup {
  return {
    id,
    name,
    exercises: exercises.map((exercise, index) => ({
      ...exercise,
      category: id,
      order: index + 1,
    })),
  }
}

const walkToGym = group('cardio', 'Cardio', [
  { id: 'walk-to-gym', name: 'Caminar al gimnasio', distanceKm: 1.5 },
])
const walkHome = group('return', 'Regreso', [
  { id: 'walk-home', name: 'Caminar a casa', distanceKm: 1.5 },
])
const flexibility = group('flexibility', 'Flexibilidad', [
  { id: 'daily-flexibility', name: 'Flexibilidad diaria', minutes: 15 },
])

const rest = {
  name: 'Día de descanso',
  location: null,
  description: 'Hoy no tienes ejercicios programados',
  isRest: true,
  groups: [],
}

export const weeklyRoutine: Workout[] = [
  {
    id: 'torso-a',
    weekday: 1,
    name: 'Torso A',
    location: 'Smart Fit',
    description: 'Fuerza y cardio',
    isRest: false,
    groups: [
      group('cardio', 'Cardio', [
        { id: 'jog-to-gym', name: 'Trotar al gimnasio', distanceKm: 1.5 },
      ]),
      group('strength', 'Fuerza', [
        { id: 'barbell-bench-press', name: 'Press de banca con barra', sets: 3, minReps: 6, maxReps: 8 },
        { id: 'assisted-pull-up', name: 'Dominadas asistidas', sets: 3, minReps: 6, maxReps: 10 },
        { id: 'incline-dumbbell-press', name: 'Press inclinado con mancuernas', sets: 3, minReps: 8, maxReps: 12 },
        { id: 'seated-cable-row', name: 'Remo sentado en polea', sets: 3, minReps: 8, maxReps: 12 },
        { id: 'lateral-raise', name: 'Elevaciones laterales', sets: 2, minReps: 12, maxReps: 15 },
        { id: 'triceps-pushdown', name: 'Tríceps en polea', sets: 2, minReps: 10, maxReps: 12 },
        { id: 'biceps-curl', name: 'Curl de bíceps', sets: 2, minReps: 10, maxReps: 12 },
      ]),
      walkHome,
      flexibility,
    ],
  },
  {
    id: 'leg-a',
    weekday: 2,
    name: 'Pierna A',
    location: 'Smart Fit',
    description: 'Fuerza y movilidad',
    isRest: false,
    groups: [
      walkToGym,
      group('strength', 'Fuerza', [
        { id: 'squat', name: 'Sentadilla libre o en Smith', sets: 3, minReps: 8, maxReps: 10 },
        { id: 'romanian-deadlift', name: 'Peso muerto rumano', sets: 3, minReps: 8, maxReps: 10 },
        { id: 'leg-press', name: 'Prensa de piernas', sets: 3, minReps: 10, maxReps: 12 },
        { id: 'leg-curl', name: 'Curl femoral', sets: 3, minReps: 10, maxReps: 12 },
        { id: 'calf-raise', name: 'Elevación de pantorrillas', sets: 3, minReps: 15, maxReps: 15 },
        { id: 'plank', name: 'Plancha abdominal', sets: 3, seconds: 30, maxSeconds: 45 },
      ]),
      walkHome,
      flexibility,
    ],
  },
  {
    id: 'cardio-mobility',
    weekday: 3,
    name: 'Cardio y movilidad',
    location: 'Casa y parque',
    description: 'Resistencia, abdomen y flexibilidad',
    isRest: false,
    groups: [
      group('warmup', 'Calentamiento', [
        { id: 'dynamic-warmup', name: 'Calentamiento dinámico', minutes: 5 },
      ]),
      group('cardio', 'Cardio', [
        { id: 'easy-jog', name: 'Trote suave por el barrio', minutes: 15, maxMinutes: 25 },
      ]),
      group('stability', 'Fuerza y estabilidad', [
        { id: 'push-up', name: 'Flexiones', sets: 3, minReps: 8, maxReps: 10 },
        { id: 'dead-bug', name: 'Dead bug', sets: 3, minReps: 10, maxReps: 10, per: 'side' },
        { id: 'bird-dog', name: 'Bird dog', sets: 3, minReps: 10, maxReps: 10, per: 'side' },
        { id: 'side-plank', name: 'Plancha lateral', sets: 3, seconds: 20, maxSeconds: 30, per: 'side' },
        { id: 'assisted-squat', name: 'Sentadilla profunda asistida', sets: 3, seconds: 30 },
        { id: 'single-leg-balance', name: 'Equilibrio sobre una pierna', sets: 3, seconds: 30, per: 'side' },
      ]),
      group('flexibility', 'Flexibilidad', [
        { id: 'full-flexibility', name: 'Flexibilidad completa', minutes: 30 },
      ]),
    ],
  },
  {
    id: 'torso-b',
    weekday: 4,
    name: 'Torso B',
    location: 'Smart Fit',
    description: 'Fuerza y movilidad',
    isRest: false,
    groups: [
      walkToGym,
      group('strength', 'Fuerza', [
        { id: 'assisted-pull-up', name: 'Dominadas asistidas', sets: 3, minReps: 6, maxReps: 10 },
        { id: 'dumbbell-press', name: 'Press militar con mancuernas', sets: 3, minReps: 8, maxReps: 10 },
        { id: 'dumbbell-row', name: 'Remo con mancuerna', sets: 3, minReps: 10, maxReps: 10, per: 'side' },
        { id: 'chest-press', name: 'Press de pecho en máquina', sets: 3, minReps: 10, maxReps: 12 },
        { id: 'face-pull', name: 'Face pull', sets: 3, minReps: 12, maxReps: 15 },
        { id: 'hammer-curl', name: 'Curl martillo', sets: 2, minReps: 10, maxReps: 12 },
        { id: 'triceps-extension', name: 'Extensión de tríceps', sets: 2, minReps: 10, maxReps: 12 },
      ]),
      walkHome,
      flexibility,
    ],
  },
  {
    id: 'leg-b',
    weekday: 5,
    name: 'Pierna B',
    location: 'Smart Fit',
    description: 'Fuerza y movilidad',
    isRest: false,
    groups: [
      walkToGym,
      group('strength', 'Fuerza', [
        { id: 'bulgarian-split-squat', name: 'Sentadilla búlgara', sets: 3, minReps: 8, maxReps: 8, per: 'leg' },
        { id: 'hip-thrust', name: 'Hip thrust', sets: 3, minReps: 10, maxReps: 12 },
        { id: 'leg-extension', name: 'Extensión de cuádriceps', sets: 3, minReps: 12, maxReps: 12 },
        { id: 'leg-curl', name: 'Curl femoral', sets: 3, minReps: 12, maxReps: 12 },
        { id: 'calf-raise', name: 'Elevación de pantorrillas', sets: 3, minReps: 15, maxReps: 15 },
        { id: 'knee-raise', name: 'Elevaciones de rodillas', sets: 3, minReps: 10, maxReps: 15 },
      ]),
      walkHome,
      flexibility,
    ],
  },
  { ...rest, id: 'saturday-rest', weekday: 6 },
  { ...rest, id: 'sunday-rest', weekday: 0 },
]
