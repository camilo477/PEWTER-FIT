import { useState } from 'react'
import { BottomNavigation } from '../components/BottomNavigation'
import { ExerciseSection } from '../components/ExerciseSection'
import { TodayHeader } from '../components/TodayHeader'
import { WorkoutSummary } from '../components/WorkoutSummary'
import { workout } from '../data/demo'

const total = workout.groups.reduce((sum, group) => sum + group.exercises.length, 0)

export function TodayScreen() {
  const [completed, setCompleted] = useState(() => new Set<string>())

  function toggleExercise(id: string) {
    setCompleted((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <>
      <main id="hoy" className="page-width">
        <TodayHeader />
        <WorkoutSummary workout={workout} completed={completed.size} total={total} />
        <div className="mt-6 space-y-6">
          {workout.groups.map((group) => (
            <ExerciseSection
              key={group.id}
              group={group}
              completed={completed}
              onToggle={toggleExercise}
            />
          ))}
        </div>
        <p role="status" className="min-h-13 py-4 text-center text-sm font-medium text-accent">
          {completed.size === total && 'Entrenamiento completado'}
        </p>
      </main>
      <BottomNavigation />
    </>
  )
}
