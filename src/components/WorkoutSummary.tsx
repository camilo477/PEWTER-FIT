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

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[1.75rem]/9 font-bold tracking-[-0.035em]">{workout.name}</h1>
        {!workout.isRest && (
          <div className="-my-1 -mr-2">
            <VideoActions target={`workout:${workout.id}`} name={workout.name} onEditWorkout={onEdit} />
          </div>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm text-muted">
        <p>
          {workout.location && `${workout.location} · `}{workout.description}
        </p>
        {!workout.isRest && (
          <p className="text-[0.8125rem] tabular-nums">
            <span className="font-semibold text-primary">{completed} de {total}</span> {unit}
          </p>
        )}
      </div>
      {!workout.isRest && (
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
