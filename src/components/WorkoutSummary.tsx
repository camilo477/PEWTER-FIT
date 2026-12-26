import { Clock3, Ellipsis, Pause, Play, Timer } from 'lucide-react'
import { useState } from 'react'
import { saveStopwatch } from '../db/workoutSessions'
import { workoutModes } from '../data/workoutModes'
import { workoutDetails } from '../exercises'
import { localDate } from '../localDate'
import { formatDuration, type StopwatchAction } from '../stopwatch'
import type { Workout, WorkoutMode, WorkoutStopwatch } from '../types/workout'
import { WorkoutModeSelector } from './WorkoutModeSelector'
import { ElapsedTime, FinishWorkoutDialog, SessionSummary } from './WorkoutTime'
import { VideoActions } from './video/VideoActions'

interface WorkoutSummaryProps {
  workout: Workout
  alternative?: WorkoutMode
  completed: number
  total: number
  completedSets: number
  date: string
  today: string
  activeDate?: string
  stopwatch?: WorkoutStopwatch
  savingProgress: boolean
  onSelect: (date: string) => void
  onEdit?: () => void
}

export function WorkoutSummary({
  workout, alternative, completed, total, completedSets, date, today, activeDate, stopwatch, savingProgress, onSelect, onEdit,
}: WorkoutSummaryProps) {
  const [dialog, setDialog] = useState<'finish' | 'summary'>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const unit = total === 1 ? 'ejercicio' : 'ejercicios'
  const hasProgress = !workout.isRest && total > 0
  const selectable = hasProgress && workout.weekday > 0 && workout.weekday < 6
  const location = workout.location
  const showLocation = location && location !== 'Smart Fit' && location !== 'Casa y parque' &&
    !Object.values(workoutModes).includes(location)
  const details = selectable && !showLocation ? workout.description : workoutDetails(workout)
  const canStart = hasProgress && date === today && !activeDate
  const paused = stopwatch?.status === 'paused'
  const finished = stopwatch?.status === 'finished'
  const close = () => setDialog(undefined)

  async function change(action: StopwatchAction) {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const saved = await saveStopwatch(date, action)
      if (!saved) {
        close()
        setError('El estado del entrenamiento ha cambiado. Revisa la sesión.')
      } else if (action === 'finish') {
        setDialog('summary')
      }
    } catch {
      setError('No se pudo guardar el cambio del cronómetro. Inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <h1 className="min-w-0 text-[1.75rem]/9 font-bold tracking-[-0.035em] wrap-anywhere">{workout.name}</h1>
        <div className="-my-1 -mr-2 shrink-0">
          {workout.isRest ? (
            <button
              type="button"
              className="icon-button text-muted"
              aria-label="Opciones del día de descanso"
              aria-haspopup="dialog"
              disabled={!onEdit}
              onClick={onEdit}
            >
              <Ellipsis size={18} aria-hidden="true" />
            </button>
          ) : (
            <VideoActions target={`workout:${workout.id}`} name={workout.name} onEditWorkout={onEdit}
              onResumeWorkout={canStart && finished ? () => change('reopen') : undefined} />
          )}
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm text-muted">
        {selectable ? (
          <WorkoutModeSelector key={alternative} date={date} workout={workout}
            alternative={alternative} disabled={savingProgress || saving} />
        ) : details && <p className="min-w-0 wrap-anywhere">{details}</p>}
        {hasProgress && (
          <p className="ml-auto text-[0.8125rem] tabular-nums">
            <span className="font-semibold text-primary">{completed} de {total}</span> {unit}
          </p>
        )}
      </div>
      {selectable && details && <p className="mt-1 text-sm text-muted wrap-anywhere">{details}</p>}
      {hasProgress && (
        <div
          role="progressbar"
          aria-label="Progreso del entrenamiento"
          aria-valuenow={completed}
          aria-valuemax={total}
          aria-valuetext={`${completed} de ${total} ${unit}`}
          className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-track"
        >
          <div
            className="h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-200"
            style={{ width: `${(completed / total) * 100}%` }}
          />
        </div>
      )}
      {activeDate && activeDate !== date && (
        <button className="mt-1 flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
          onClick={() => onSelect(activeDate)}>
          <Timer size={16} aria-hidden="true" />
          Volver al entrenamiento · {localDate(activeDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
        </button>
      )}
      {canStart && !stopwatch && (
        <button className="mt-1 -mb-3 flex min-h-11 items-center gap-2 text-sm font-medium text-accent"
          disabled={saving} onClick={() => change('start')}>
          <Play size={15} aria-hidden="true" /> Iniciar entrenamiento
        </button>
      )}
      {stopwatch && !finished && (
        <div className="mt-1 -mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 text-sm font-medium">
          <div className="flex flex-col">
            <ElapsedTime watch={stopwatch} />
            {paused && <span className="text-xs text-muted">En pausa</span>}
          </div>
          <button disabled={saving} className="flex min-h-11 items-center gap-1.5"
            aria-label={paused ? 'Reanudar entrenamiento' : 'Pausar entrenamiento'}
            onClick={() => change(paused ? 'resume' : 'pause')}>
            {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            {paused ? 'Reanudar' : 'Pausar'}
          </button>
          <button disabled={saving || savingProgress} aria-haspopup="dialog" aria-label="Finalizar entrenamiento"
            className="min-h-11 text-accent disabled:opacity-50" onClick={() => setDialog('finish')}>
            Finalizar
          </button>
        </div>
      )}
      {finished && (
        <button className="mt-1 -mb-3 flex min-h-11 items-center gap-2 text-sm font-medium tabular-nums"
          aria-haspopup="dialog" onClick={() => setDialog('summary')}>
          <Clock3 size={16} className="text-muted" aria-hidden="true" />
          {formatDuration(stopwatch.elapsedMs)}
          <span className="ml-1 text-accent">Ver resumen</span>
        </button>
      )}
      {error && dialog !== 'finish' && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
      {dialog === 'finish' && stopwatch && !finished && (
        <FinishWorkoutDialog date={date} pending={total - completed} busy={saving} error={error}
          onClose={close} onFinish={() => change('finish')} />
      )}
      {dialog === 'summary' && finished && (
        <SessionSummary name={workout.name} date={date} elapsedMs={stopwatch.elapsedMs}
          completed={completed} total={total} completedSets={completedSets} onClose={close} />
      )}
    </div>
  )
}
