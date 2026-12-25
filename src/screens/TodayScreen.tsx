import { useState } from 'react'
import { BottomNavigation } from '../components/BottomNavigation'
import { ExerciseList } from '../components/ExerciseSection'
import { TodayHeader } from '../components/TodayHeader'
import { WorkoutSummary } from '../components/WorkoutSummary'
import { WorkoutEditor } from '../components/editor/WorkoutEditor'
import { TimerBar } from '../components/timers/TimerBar'
import { localDate } from '../localDate'
import { checkIds } from '../exercises'
import { useToday } from '../hooks/useToday'
import { useWorkoutSession } from '../hooks/useWorkoutSession'
import type { Workout } from '../types/workout'

export function TodayScreen() {
  const today = useToday()
  const [manualDate, setManualDate] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ date: string; workout: Workout }>()
  const date = editing?.date ?? manualDate ?? today
  const selected = localDate(date)
  const {
    workout, plan, completed, records, recordSet, toggleChecks, readFailed, retryRead,
    failedDate, blocked, retrySave, confirmTime, unavailableTimer, stopwatch, activeDate, savingProgress,
  } = useWorkoutSession(date)
  const exercises = workout?.groups.flatMap((group) => group.exercises) ?? []
  const count = exercises.filter((exercise) =>
    checkIds(exercise).every((id) => completed.has(id)),
  ).length
  const completedSets = records.reduce((sum, record) => sum + record.sets.filter((set) => set.completed).length, 0)

  function selectDate(id: string) {
    setManualDate(id === today ? null : id)
  }

  const screen = editing ? (
    <WorkoutEditor
      date={editing.date}
      workout={editing.workout}
      completed={completed}
      records={records}
      hasStopwatch={!!stopwatch}
      plan={plan}
      retryRead={retryRead}
      onClose={() => {
        selectDate(editing.date)
        setEditing(undefined)
        window.scrollTo(0, 0)
      }}
    />
  ) : (
    <>
      <main id="hoy" className="page-width">
        <TodayHeader today={today} selected={selected} onSelect={selectDate} />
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
            key={`summary-${date}`}
            workout={workout}
            completed={count}
            total={exercises.length}
            completedSets={completedSets}
            date={date}
            today={today}
            activeDate={activeDate}
            stopwatch={stopwatch}
            savingProgress={savingProgress || blocked}
            onSelect={selectDate}
            onEdit={blocked ? undefined : () => setEditing({ date, workout })}
          />
        )}
        {workout && !workout.isRest && exercises.length > 0 && (
          <div key={date} className="mt-6">
            <fieldset className="min-w-0 space-y-6" disabled={blocked}>
              <ExerciseList
                date={date}
                groups={workout.groups}
                records={records}
                completed={completed}
                onToggle={toggleChecks}
                onRecord={recordSet}
              />
            </fieldset>
            <p role="status" className="min-h-13 py-4 text-center text-sm font-medium text-accent">
              {count === exercises.length && 'Entrenamiento completado'}
            </p>
          </div>
        )}
        {failedDate && (
          <div
            role="alert"
            className="sticky bottom-(--nav-space) flex items-center justify-between gap-3 bg-surface px-4 py-1 text-sm"
          >
            <span>
              No se pudo guardar tu progreso{failedDate !== date && ` del ${failedDate}`}.
            </span>
            <button type="button" className="min-h-11 font-medium text-accent" onClick={retrySave}>
              Reintentar
            </button>
          </div>
        )}
      </main>
      <BottomNavigation onToday={() => setManualDate(null)} />
    </>
  )
  return (
    <>
      {screen}
      <TimerBar date={date} onConfirm={confirmTime} unavailableTimer={unavailableTimer} blocked={blocked || !!editing} />
    </>
  )
}
