import { Ellipsis } from 'lucide-react'
import { workoutDetails } from '../exercises'
import type { Workout } from '../types/workout'
import { VideoActions } from './video/VideoActions'

interface WorkoutSummaryProps {
  workout: Workout
  completed: number
  total: number
  onEdit?: () => void
}

export function WorkoutSummary({ workout, completed, total, onEdit }: WorkoutSummaryProps) {
  const unit = total === 1 ? 'ejercicio' : 'ejercicios'
  const hasProgress = !workout.isRest && total > 0
  const details = workoutDetails(workout)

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
            <VideoActions target={`workout:${workout.id}`} name={workout.name} onEditWorkout={onEdit} />
          )}
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm text-muted">
        {details && <p className="min-w-0 wrap-anywhere">{details}</p>}
        {hasProgress && (
          <p className="ml-auto text-[0.8125rem] tabular-nums">
            <span className="font-semibold text-primary">{completed} de {total}</span> {unit}
          </p>
        )}
      </div>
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
    </div>
  )
}
