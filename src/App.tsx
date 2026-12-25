import { useEffect, useState } from 'react'
import { BottomNavigation } from './components/BottomNavigation'
import { WorkoutEditor } from './components/editor/WorkoutEditor'
import { TimerBar } from './components/timers/TimerBar'
import { useToday } from './hooks/useToday'
import { useWorkoutSession } from './hooks/useWorkoutSession'
import { CalendarScreen } from './screens/CalendarScreen'
import { TodayScreen } from './screens/TodayScreen'
import type { Workout } from './types/workout'

export function App() {
  const today = useToday()
  const [manualDate, setManualDate] = useState<string | null>(null)
  const [calendar, setCalendar] = useState(false)
  const [calendarDate, setCalendarDate] = useState<string>()
  const [editing, setEditing] = useState<{ date: string; workout: Workout }>()
  const date = editing?.date ?? manualDate ?? today
  const selected = calendarDate ?? today
  const session = useWorkoutSession(date, !calendar)
  const { failedDate, blocked, retrySave, confirmTime, unavailableTimer } = session

  useEffect(() => {
    document.title = calendar ? 'Calendario · Pewter Fit' : 'Hoy · Pewter Fit'
  }, [calendar])

  function selectDate(id: string) {
    setManualDate(id === today ? null : id)
  }

  function openWorkout(id: string) {
    selectDate(id)
    setEditing(undefined)
    setCalendar(false)
    window.scrollTo(0, 0)
  }

  return (
    <>
      {editing ? (
        <WorkoutEditor
          date={editing.date}
          workout={editing.workout}
          completed={session.completed}
          records={session.records}
          hasStopwatch={!!session.stopwatch}
          plan={session.plan}
          retryRead={session.retryRead}
          onClose={() => openWorkout(editing.date)}
        />
      ) : (
        <>
          <main className="page-width">
            {calendar ? (
              <CalendarScreen today={today} selected={selected} onSelect={setCalendarDate} onOpen={openWorkout} />
            ) : (
              <TodayScreen date={date} today={today} session={session} onSelect={selectDate}
                onEdit={(workout) => setEditing({ date, workout })} />
            )}
            {failedDate && (
              <div role="alert"
                className="sticky bottom-(--nav-space) flex items-center justify-between gap-3 bg-surface px-4 py-1 text-sm">
                <span>
                  No se pudo guardar tu progreso{(calendar || failedDate !== date) && ` del ${failedDate}`}.
                </span>
                <button type="button" className="min-h-11 font-medium text-accent" onClick={retrySave}>
                  Reintentar
                </button>
              </div>
            )}
          </main>
          <BottomNavigation calendar={calendar} onToday={() => openWorkout(today)} onCalendar={() => {
            setCalendar(true)
            window.scrollTo(0, 0)
          }} />
        </>
      )}
      <TimerBar date={calendar ? selected : date} onConfirm={confirmTime} unavailableTimer={unavailableTimer}
        blocked={blocked || !!editing} />
    </>
  )
}
