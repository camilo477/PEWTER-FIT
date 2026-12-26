import type { ExerciseDefinition, Workout, WorkoutMode } from '../types/workout'
import { group, weeklyRoutine } from './weeklyRoutine'

export const workoutModes: Record<WorkoutMode, string> = {
  gym: 'Gimnasio',
  dumbbells: 'Casa con pesas',
  bodyweight: 'Casa sin pesas',
}

export function defaultMode(weekday: Workout['weekday']): WorkoutMode {
  return weekday === 3 ? 'bodyweight' : 'gym'
}

// Compartir el identificador, la carga y el vídeo solo si se repite el mismo movimiento.
const originals = weeklyRoutine.flatMap((day) => day.groups.flatMap((section) => section.exercises))
function same(id: string): ExerciseDefinition {
  const exercise = originals.find((item) => item.id === id)
  if (!exercise) throw new Error(`Ejercicio desconocido: ${id}`)
  return exercise
}

const indoorMarch = { id: 'march-in-place', name: 'Marcha rápida en el sitio' }
const easyJog = same('easy-jog')

export function wednesdaySwap(item: ExerciseDefinition) {
  if (!('minutes' in item)) return
  if (item.id === easyJog.id && item.name === easyJog.name) return indoorMarch
  if (item.id === indoorMarch.id && item.name === indoorMarch.name) return { id: easyJog.id, name: easyJog.name }
}

const warmup = group('warmup', 'Calentamiento', [same('dynamic-warmup')])
const cardio = group('cardio', 'Cardio', [{ ...indoorMarch, minutes: 8 }])
const flexibility = group('flexibility', 'Flexibilidad', [same('daily-flexibility')])

function home(exercises: ExerciseDefinition[]) {
  return [warmup, cardio, group('strength', 'Fuerza', exercises), flexibility]
}

function mobility(aerobic: ExerciseDefinition, stability: ExerciseDefinition) {
  return [
    warmup,
    group('cardio', 'Cardio', [aerobic]),
    group('stability', 'Fuerza y estabilidad', [
      stability, same('dead-bug'), same('bird-dog'), same('side-plank'), same('single-leg-balance'),
    ]),
    group('flexibility', 'Flexibilidad', [same('full-flexibility')]),
  ]
}

const walkout: ExerciseDefinition = { id: 'bridge-walkout', name: 'Caminata de talones en puente (ida y vuelta)', sets: 2, minReps: 6, maxReps: 8 }
const calfRaise: ExerciseDefinition = { id: 'dumbbell-calf-raise', name: 'Elevación de pantorrillas con mancuernas', sets: 3, minReps: 12, maxReps: 15 }
const closedPushUp: ExerciseDefinition = { id: 'close-push-up', name: 'Flexiones cerradas', sets: 2, minReps: 6, maxReps: 10 }

const dumbbells: Record<number, Workout['groups']> = {
  1: home([
    { id: 'dumbbell-floor-press', name: 'Press con mancuernas en el suelo', sets: 3, minReps: 8, maxReps: 12 },
    same('dumbbell-row'),
    same('lateral-raise'),
    { id: 'dumbbell-curl', name: 'Curl de bíceps con mancuernas', sets: 2, minReps: 10, maxReps: 12 },
    { id: 'lying-dumbbell-extension', name: 'Extensión de tríceps con mancuernas en el suelo', sets: 2, minReps: 10, maxReps: 12 },
  ]),
  2: home([
    { id: 'goblet-squat', name: 'Sentadilla goblet', sets: 3, minReps: 10, maxReps: 12 },
    { id: 'dumbbell-rdl', name: 'Peso muerto rumano con mancuernas', sets: 3, minReps: 8, maxReps: 12 },
    { id: 'dumbbell-reverse-lunge', name: 'Zancadas hacia atrás con mancuernas', sets: 2, minReps: 8, maxReps: 10, per: 'leg' },
    calfRaise,
    same('plank'),
  ]),
  3: mobility(
    { ...indoorMarch, minutes: 15, maxMinutes: 25 },
    { id: 'suitcase-march', name: 'Marcha en el sitio con una mancuerna a un lado', sets: 2, seconds: 30, per: 'side' },
  ),
  4: home([
    same('dumbbell-press'),
    { id: 'bent-over-dumbbell-row', name: 'Remo inclinado con dos mancuernas', sets: 3, minReps: 8, maxReps: 12 },
    { id: 'dumbbell-reverse-fly', name: 'Aperturas inversas con mancuernas de pie', sets: 2, minReps: 12, maxReps: 15 },
    closedPushUp,
    same('hammer-curl'),
  ]),
  5: home([
    { id: 'weighted-glute-bridge', name: 'Puente de glúteos con una mancuerna', sets: 3, minReps: 12, maxReps: 15 },
    { id: 'dumbbell-split-squat', name: 'Zancada estática con mancuernas', sets: 3, minReps: 8, maxReps: 10, per: 'leg' },
    walkout,
    calfRaise,
    same('dead-bug'),
  ]),
}

const bodyweight: Record<number, Workout['groups']> = {
  1: home([
    same('push-up'),
    { id: 'prone-w', name: 'Elevaciones en W boca abajo', sets: 3, minReps: 10, maxReps: 12 },
    { id: 'wall-slide', name: 'Deslizamientos de brazos en pared', sets: 2, minReps: 10, maxReps: 12 },
    { id: 'self-resisted-curl', name: 'Curl de bíceps contra la otra mano', sets: 2, minReps: 10, maxReps: 12, per: 'side' },
    { id: 'shoulder-taps', name: 'Toques de hombro en plancha', sets: 2, minReps: 8, maxReps: 10, per: 'side' },
  ]),
  2: home([
    { id: 'bodyweight-squat', name: 'Sentadillas', sets: 3, minReps: 12, maxReps: 15 },
    { id: 'reverse-lunge', name: 'Zancadas hacia atrás', sets: 2, minReps: 8, maxReps: 10, per: 'leg' },
    { id: 'glute-bridge', name: 'Puente de glúteos', sets: 3, minReps: 12, maxReps: 15 },
    { id: 'bodyweight-calf-raise', name: 'Elevación de pantorrillas sin peso', sets: 3, minReps: 15, maxReps: 20 },
    same('plank'),
  ]),
  4: home([
    { id: 'pike-push-up', name: 'Flexiones pica con rodillas flexionadas', sets: 3, minReps: 5, maxReps: 8 },
    { id: 'reverse-snow-angel', name: 'Ángeles invertidos en el suelo', sets: 3, minReps: 8, maxReps: 12 },
    closedPushUp,
    { id: 'prone-t', name: 'Elevaciones en T boca abajo', sets: 2, minReps: 10, maxReps: 12 },
    same('bird-dog'),
  ]),
  5: home([
    { id: 'single-leg-bridge', name: 'Puente de glúteos unilateral', sets: 3, minReps: 8, maxReps: 12, per: 'leg' },
    { id: 'wall-sit', name: 'Sentadilla isométrica en pared', sets: 3, seconds: 30, maxSeconds: 45 },
    walkout,
    { id: 'single-leg-calf-raise', name: 'Elevación de pantorrilla a una pierna', sets: 2, minReps: 10, maxReps: 15, per: 'leg' },
    same('dead-bug'),
  ]),
}

const gym: Record<number, Workout['groups']> = {
  3: mobility(
    { id: 'stationary-bike', name: 'Bicicleta estática', minutes: 20, maxMinutes: 25 },
    { id: 'pallof-press', name: 'Press Pallof en polea', sets: 2, minReps: 10, maxReps: 12, per: 'side' },
  ),
}

export function originalForMode(day: Workout, mode: WorkoutMode): Workout {
  if (mode === defaultMode(day.weekday)) return day
  const groups = { gym, dumbbells, bodyweight }[mode][day.weekday]
  if (!groups || day.isRest) throw new Error('No hay alternativa para este día.')
  return { ...day, id: `${day.id}-${mode}`, location: workoutModes[mode], groups }
}
