import { useState } from 'react'
import { BottomNavigation } from '../components/BottomNavigation'
import { ExerciseSection } from '../components/ExerciseSection'
import { TodayHeader } from '../components/TodayHeader'
import { WorkoutSummary } from '../components/WorkoutSummary'
import { weeklyRoutine } from '../data/weeklyRoutine'
import { checkIds } from '../exercises'
import { useToday } from '../hooks/useToday'

type Sessions = Record<string, ReadonlySet<string>>

export function TodayScreen() {
  const today = useToday()
  const [manualDate, setManualDate] = useState<string | null>(null)
  const [sessions, setSessions] = useState<Sessions>({})
  const date = manualDate ?? today
  // Mediodía local evita interpretar una fecha sin hora como medianoche UTC.
  const selected = new Date(`${date}T12:00:00`)
  const workout = weeklyRoutine.find((day) => day.weekday === selected.getDay())!
  const completed = sessions[date] ?? new Set<string>()
  const exercises = workout.groups.flatMap((group) => group.exercises)
  const count = exercises.filter((exercise) =>
    checkIds(exercise).every((id) => completed.has(id)),
  ).length

  function selectDate(id: string) {
    setManualDate(id === today ? null : id)
  }

  function toggleChecks(ids: string[]) {
    setSessions((current) => {
      const next = new Set(current[date])
      const clear = ids.every((id) => next.has(id))
      for (const id of ids) {
        if (clear) next.delete(id)
        else next.add(id)
      }
      return { ...current, [date]: next }
    })
  }

  return (
    <>
      <main id="hoy" className="page-width">
        <TodayHeader today={today} selected={selected} onSelect={selectDate} />
        <WorkoutSummary workout={workout} completed={count} total={exercises.length} />
        {!workout.isRest && (
          <div key={date} className="mt-6">
            <div className="space-y-6">
              {workout.groups.map((group) => (
                <ExerciseSection
                  key={group.id}
                  group={group}
                  completed={completed}
                  onToggle={toggleChecks}
                />
              ))}
            </div>
            <p role="status" className="min-h-13 py-4 text-center text-sm font-medium text-accent">
              {count === exercises.length && 'Entrenamiento completado'}
            </p>
          </div>
        )}
      </main>
      <BottomNavigation onToday={() => setManualDate(null)} />
    </>
  )
}
