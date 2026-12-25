import { useEffect, useRef, useState } from 'react'
import { BottomNavigation, destinations, type Destination } from './components/BottomNavigation'
import { CardioProvider, RouteNotice } from './components/cardio/CardioProvider'
import { WorkoutEditor } from './components/editor/WorkoutEditor'
import { TimerBar } from './components/timers/TimerBar'
import { useAndroidBack } from './hooks/useAndroidBack'
import { useToday } from './hooks/useToday'
import { useWorkoutSession } from './hooks/useWorkoutSession'
import { CalendarScreen } from './screens/CalendarScreen'
import { ProgressScreen, type ProgressSelection } from './screens/ProgressScreen'
import { TodayScreen } from './screens/TodayScreen'
import type { Workout } from './types/workout'

export function App() {
  const today = useToday()
  const [manualDate, setManualDate] = useState<string | null>(null)
  const [screen, setScreen] = useState<Destination>('today')
  const returnTo = useRef<Destination>('today')
  const cancelEditor = useRef<HTMLButtonElement>(null)
  const [calendarDate, setCalendarDate] = useState<string>()
  const [progress, setProgress] = useState<ProgressSelection>({
    section: 'strength',
    strength: { months: 3 },
    cardio: { activity: 'running', months: 3, metric: 'pace' },
    flexibilityMonths: 3,
    body: { months: 3 },
  })
  const [editing, setEditing] = useState<{ date: string; workout: Workout }>()
  const date = editing?.date ?? manualDate ?? today
  const selected = calendarDate ?? today
  const session = useWorkoutSession(date, screen === 'today')
  const { failedDate, blocked, retrySave, confirmTime, unavailableTimer } = session

  useEffect(() => {
    document.title = `${destinations[screen].name} · Pewter Fit`
  }, [screen])

  function selectDate(id: string) {
    setManualDate(id === today ? null : id)
  }

  function openWorkout(id: string) {
    if (!editing) returnTo.current = screen
    selectDate(id)
    setEditing(undefined)
    setScreen('today')
    window.scrollTo(0, 0)
  }

  function navigate(destination: Destination) {
    returnTo.current = 'today'
    if (destination === 'today') selectDate(today)
    setScreen(destination)
    window.scrollTo(0, 0)
  }

  useAndroidBack(() => {
    if (editing) cancelEditor.current?.click()
    else if (screen === 'today' && returnTo.current !== 'today') navigate(returnTo.current)
    else if (screen !== 'today' || date !== today) navigate('today')
    else return false
    return true
  })

  return (
    <CardioProvider onOpen={(id) => { if (!editing && (screen !== 'today' || date !== id)) openWorkout(id) }}>
      {editing ? (
        <WorkoutEditor
          cancelRef={cancelEditor}
          date={editing.date}
          workout={editing.workout}
          completed={session.completed}
          records={session.records}
          cardio={session.cardio}
          hasStopwatch={!!session.stopwatch}
          plan={session.plan}
          retryRead={session.retryRead}
          onClose={() => openWorkout(editing.date)}
        />
      ) : (
        <>
          <main className="page-width">
            <RouteNotice date={screen === 'today' ? date : undefined} />
            {screen === 'calendar' ? (
              <CalendarScreen today={today} selected={selected} onSelect={setCalendarDate} onOpen={openWorkout} />
            ) : screen === 'progress' ? (
              <ProgressScreen today={today} selection={progress} onSelect={setProgress} onOpen={openWorkout} />
            ) : (
              <TodayScreen date={date} today={today} session={session} onSelect={selectDate}
                onEdit={(workout) => setEditing({ date, workout })} />
            )}
            {failedDate && (
              <div role="alert"
                className="sticky bottom-(--nav-space) flex items-center justify-between gap-3 bg-surface px-4 py-1 text-sm">
                <span>
                  No se pudo guardar tu progreso{(screen !== 'today' || failedDate !== date) && ` del ${failedDate}`}.
                </span>
                <button type="button" className="min-h-11 font-medium text-accent" onClick={retrySave}>
                  Reintentar
                </button>
              </div>
            )}
          </main>
          <BottomNavigation active={screen} onNavigate={navigate} />
        </>
      )}
      <TimerBar date={screen === 'calendar' ? selected : screen === 'today' ? date : undefined}
        onConfirm={confirmTime} unavailableTimer={unavailableTimer}
        blocked={blocked || !!editing} />
    </CardioProvider>
  )
}
