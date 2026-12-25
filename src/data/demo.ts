import type { Workout } from '../types/workout'

export const week = [
  { label: 'Lun', day: 4 },
  { label: 'Mar', day: 5 },
  { label: 'Mié', day: 6 },
  { label: 'Jue', day: 7 },
  { label: 'Vie', day: 8 },
  { label: 'Sáb', day: 9 },
  { label: 'Dom', day: 10 },
]

export const workout: Workout = {
  name: 'Torso A',
  description: 'Smart Fit · Fuerza y cardio',
  groups: [
    {
      id: 'cardio',
      name: 'Cardio',
      exercises: [
        { id: 'jog-to-gym', name: 'Trotar al gimnasio', details: '1,5 km' },
      ],
    },
    {
      id: 'strength',
      name: 'Fuerza',
      exercises: [
        {
          id: 'barbell-bench-press',
          name: 'Press de banca con barra',
          details: '3 series × 6–8 repeticiones',
        },
        {
          id: 'assisted-pull-up',
          name: 'Dominadas asistidas',
          details: '3 series × 6–10 repeticiones',
        },
        {
          id: 'incline-dumbbell-press',
          name: 'Press inclinado con mancuernas',
          details: '3 series × 8–12 repeticiones',
        },
        {
          id: 'seated-cable-row',
          name: 'Remo sentado en polea',
          details: '3 series × 8–12 repeticiones',
        },
        {
          id: 'lateral-raise',
          name: 'Elevaciones laterales',
          details: '2 series × 12–15 repeticiones',
        },
        {
          id: 'triceps-pushdown',
          name: 'Tríceps en polea',
          details: '2 series × 10–12 repeticiones',
        },
        {
          id: 'biceps-curl',
          name: 'Curl de bíceps',
          details: '2 series × 10–12 repeticiones',
        },
      ],
    },
    {
      id: 'return',
      name: 'Regreso',
      exercises: [
        { id: 'walk-home', name: 'Caminar a casa', details: '1,5 km' },
      ],
    },
    {
      id: 'flexibility',
      name: 'Flexibilidad',
      exercises: [
        { id: 'flexibility-routine', name: 'Rutina de flexibilidad', details: '15 minutos' },
      ],
    },
  ],
}
