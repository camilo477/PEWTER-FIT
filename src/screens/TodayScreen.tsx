import { useState } from 'react'
import { BackupDialog } from '../components/BackupDialog'
import { ExerciseList } from '../components/ExerciseSection'
import { TodayHeader } from '../components/TodayHeader'
import { WorkoutSummary } from '../components/WorkoutSummary'
import type { useWorkoutSession } from '../hooks/useWorkoutSession'
import { localDate } from '../localDate'
import type { Workout } from '../types/workout'

interface TodayScreenProps {
  date: string
  today: string
  session: ReturnType<typeof useWorkoutSession>
  onSelect: (date: string) => void
  onEdit: (workout: Workout) => void
}

export function TodayScreen({ date, today, session, onSelect, onEdit }: TodayScreenProps) {
  const [settings, setSettings] = useState(false)
  const [revision, setRevision] = useState(0)
  const {
    workout, completed, records, recordSet, toggleChecks, readFailed, retryRead,
    blocked, stopwatch, activeDate, savingProgress, count, total, completedSets,
  } = session

  return (
    <>
      <TodayHeader today={today} selected={localDate(date)} onSelect={onSelect} onSettings={() => setSettings(true)} />
      {settings && <BackupDialog pending={savingProgress || blocked} onClose={() => setSettings(false)}
        onRestored={() => setRevision((value) => value + 1)} />}
      {readFailed && (
        <div role="alert" className="mt-5 flex items-center justify-between gap-3 text-sm">
          No se pudo cargar tu entrenamiento.
          <button type="button" className="min-h-11 font-medium text-accent" onClick={retryRead}>
            Reintentar
          </button>
        </div>
      )}
      {workout && (
        <WorkoutSummary
          key={`summary-${date}-${revision}`}
          workout={workout}
          alternative={session.plan?.alternative}
          completed={count}
          total={total}
          completedSets={completedSets}
          date={date}
          today={today}
          activeDate={activeDate}
          stopwatch={stopwatch}
          savingProgress={savingProgress || blocked}
          onSelect={onSelect}
          onEdit={blocked ? undefined : () => onEdit(workout)}
        />
      )}
      {workout && !workout.isRest && total > 0 && (
        <div key={`${date}-${revision}-${workout.id}`} className="mt-6">
          <fieldset className="min-w-0 space-y-6" disabled={blocked}>
            <ExerciseList
              date={date}
              workout={workout}
              alternative={session.plan?.alternative}
              records={records}
              cardio={session.cardio}
              completed={completed}
              onToggle={toggleChecks}
              onRecord={recordSet}
            />
          </fieldset>
          <p role="status" className="min-h-13 py-4 text-center text-sm font-medium text-accent">
            {count === total && 'Entrenamiento completado'}
          </p>
        </div>
      )}
    </>
  )
}
