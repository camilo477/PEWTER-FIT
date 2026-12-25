import { includesCardio, type CardioRecord } from '../../cardio'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { readCopyWeek, type CopySource } from '../../db/workoutSessions'
import { copyWorkout } from '../../editor/workoutDraft'
import { reconcileProgress, withoutRounds } from '../../exercises'
import { addDays, formatDate, localDate } from '../../localDate'
import { reconcileSets } from '../../performance'
import type { ExercisePerformance } from '../../types/performance'
import type { Workout } from '../../types/workout'
import { Dialog } from '../Dialog'

interface CopyWorkoutDialogProps {
  destination: string
  workout: Workout
  completed: ReadonlySet<string>
  records: ExercisePerformance[]
  cardio: CardioRecord[]
  replacing: boolean
  onCopy: (draft: Workout, videoFrom?: string) => void
  onClose: () => void
}

const weekFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7))
}

export function CopyWorkoutDialog({
  destination, workout, completed, records, cardio, replacing, onCopy, onClose,
}: CopyWorkoutDialogProps) {
  const [monday, setMonday] = useState(() => startOfWeek(localDate(destination)))
  const [exact, setExact] = useState('')
  const [choices, setChoices] = useState<CopySource[]>()
  const [source, setSource] = useState<CopySource>()
  const [keepVideo, setKeepVideo] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    setChoices(undefined)
    setFailed(false)
    readCopyWeek(monday, destination).then((rows) => {
      if (!active) return
      setChoices(rows)
      if (exact) setSource(rows.find((row) => row.date === exact))
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [monday, exact, destination])

  function moveWeek(days: number) {
    setExact('')
    setMonday(addDays(monday, days))
  }

  if (source) {
    const origin = source.workout
    const count = origin.groups.reduce((sum, group) => sum + group.exercises.length, 0)
    const { lost } = reconcileProgress(workout, completed, withoutRounds(origin))

    return (
      <Dialog title="Copiar entrenamiento" subtitle={formatDate(localDate(source.date))} onClose={onClose}>
        <div className="space-y-1 text-sm text-muted wrap-anywhere">
          <h3 className="text-base font-medium text-primary">{origin.name}</h3>
          {origin.location && <p>{origin.location}</p>}
          <p>{count} {count === 1 ? 'ejercicio' : 'ejercicios'} · {origin.groups.map((g) => g.name).join(', ')}</p>
        </div>
        {source.hasVideo && (
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 accent-accent" checked={keepVideo}
              onChange={(event) => setKeepVideo(event.target.checked)} />
            Conservar vídeo del entrenamiento
          </label>
        )}
        {replacing && <p className="text-sm">La copia reemplazará el contenido del borrador.</p>}
        {cardio.some((route) => !includesCardio(origin, route.exerciseId)) && (
          <p className="text-sm text-accent">La copia quitará recorridos de esta fecha al guardar.</p>
        )}
        {(lost.length > 0 || reconcileSets(records, origin).lost.length > 0) && (
          <p className="text-sm text-accent">
            Al guardar se quitarán las marcas y series de esta fecha que no sean compatibles con la copia.
          </p>
        )}
        <div className="flex gap-3">
          <button className="action-cancel" onClick={onClose}>Cancelar</button>
          <button
            className="action-confirm"
            onClick={() => onCopy(copyWorkout(origin, workout.weekday), source.hasVideo && keepVideo ? origin.id : undefined)}
          >
            Usar copia
          </button>
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog title="Copiar entrenamiento de otro día" onClose={onClose}>
      <div className="flex items-center justify-between text-sm">
        <button className="icon-button -ml-2" aria-label="Semana anterior" onClick={() => moveWeek(-7)}>
          <ChevronLeft size={19} />
        </button>
        <span aria-live="polite">{weekFormat.formatRange(monday, addDays(monday, 6))}</span>
        <button className="icon-button -mr-2" aria-label="Semana siguiente" onClick={() => moveWeek(7)}>
          <ChevronRight size={19} />
        </button>
      </div>
      {failed ? (
        <p role="alert" className="text-sm">
          No se pudieron consultar los entrenamientos.{' '}
          <button className="min-h-11 text-accent" onClick={() => moveWeek(0)}>Reintentar</button>
        </p>
      ) : !choices ? (
        <p className="text-sm text-muted">Cargando entrenamientos…</p>
      ) : choices.length ? (
        <div className="divide-y divide-divider">
          {choices.map((choice) => (
            <button
              key={choice.date}
              className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-divider"
              onClick={() => setSource(choice)}
            >
              <span className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
                <span className="text-[0.8125rem] text-muted">
                  {localDate(choice.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
                </span>
                <span className="text-[0.9375rem] font-medium">{choice.workout.name}</span>
              </span>
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
            </button>
          ))}
        </div>
      ) : <p className="text-sm text-muted">No hay entrenamientos para copiar esta semana.</p>}
      <label className="flex items-center justify-between gap-2 text-sm text-muted">
        Ir a fecha
        <input
          type="date" name="sourceDate" value={exact}
          className="min-h-11 min-w-0 rounded-xl border border-track bg-canvas px-3 text-base text-primary"
          onChange={(event) => {
            const id = event.target.value
            setExact(id)
            if (id) setMonday(startOfWeek(localDate(id)))
          }}
        />
      </label>
      {exact && choices && (
        <p role="status" className="text-sm text-muted">
          {exact === destination ? 'Elige una fecha distinta al destino.' : 'Esa fecha es un día de descanso.'}
        </p>
      )}
      <button className="action-cancel w-full" onClick={onClose}>Cancelar</button>
    </Dialog>
  )
}
