import type { ExerciseDefinition, StretchRound } from '../types/workout'

const stretches = [
  { id: 'cat-cow', name: 'Gato-vaca', minutes: 1 },
  { id: 'thoracic-rotations', name: 'Rotaciones torácicas', minutes: 1 },
  { id: 'hip-transitions', name: 'Transiciones 90/90', minutes: 2 },
  { id: 'hamstrings', name: 'Estiramiento de isquiotibiales con toalla', minutes: 2 },
  { id: 'hip-flexors', name: 'Estiramiento de flexores de cadera', minutes: 2 },
  { id: 'butterfly', name: 'Mariposa', minutes: 1 },
  { id: 'deep-squat', name: 'Sentadilla profunda asistida', minutes: 2 },
  { id: 'ankle-mobility', name: 'Rodilla hacia la pared', minutes: 2 },
  { id: 'calves', name: 'Estiramiento de pantorrillas', minutes: 1 },
  { id: 'chest', name: 'Estiramiento de pecho', minutes: 1 },
]

function round(number: number): StretchRound {
  const id = `stretch-round-${number}`
  return {
    id,
    name: `Ronda ${number}`,
    stretches: stretches.map((stretch, index) => ({
      ...stretch,
      id: `${id}-${stretch.id}`,
      category: 'flexibility',
      order: index + 1,
    })),
  }
}

const minutesPerRound = stretches.reduce((sum, stretch) => sum + stretch.minutes, 0)
const firstRound = round(1)

export const dailyFlexibility: ExerciseDefinition = {
  id: 'daily-flexibility',
  name: 'Rutina diaria de flexibilidad',
  minutes: minutesPerRound,
  rounds: [firstRound],
}

export const fullFlexibility: ExerciseDefinition = {
  id: 'full-flexibility',
  name: 'Rutina completa de flexibilidad',
  minutes: minutesPerRound * 2,
  rounds: [firstRound, round(2)],
}
