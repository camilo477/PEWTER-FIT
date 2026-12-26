import { Building2, Check, ChevronDown, Dumbbell, House } from 'lucide-react'
import { useState } from 'react'
import { defaultMode, workoutModes } from '../data/workoutModes'
import { saveWorkoutSession, WorkoutChangeError } from '../db/workoutSessions'
import type { ProgressLoss } from '../types/performance'
import type { Workout, WorkoutMode } from '../types/workout'
import { Dialog } from './Dialog'
import { Confirmation, LostProgress } from './editor/RoutineDialog'

const icons = { gym: Building2, dumbbells: Dumbbell, bodyweight: House }

interface Props {
  date: string
  workout: Workout
  alternative?: WorkoutMode
  disabled: boolean
}

export function WorkoutModeSelector({ date, workout, alternative, disabled }: Props) {
  const mode = alternative ?? defaultMode(workout.weekday)
  const Icon = icons[mode]
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ target: WorkoutMode; lost: ProgressLoss }>()

  function close() {
    setOpen(false)
    setPending(undefined)
    setError('')
  }

  async function select(target: WorkoutMode, confirmedLoss?: ProgressLoss) {
    if (busy || disabled) return
    if (target === mode) return close()
    setBusy(true)
    setError('')
    try {
      const result = await saveWorkoutSession(date, workout, 'date', { alternative, switchTo: target, confirmedLoss })
      if (result) setPending({ target, lost: result.lost })
      else close()
    } catch (cause) {
      setPending(undefined)
      setError(cause instanceof WorkoutChangeError ? cause.message : 'No se pudo cambiar la modalidad. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="-my-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg font-medium text-primary hover:text-accent"
        aria-label={`Modalidad de entrenamiento, ${workoutModes[mode]}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled || busy}
        onClick={() => setOpen(true)}
      >
        <Icon size={15} aria-hidden="true" className="text-muted" />
        {workoutModes[mode]}
        <ChevronDown size={15} aria-hidden="true" className="text-muted" />
      </button>
      {open && !pending && (
        <Dialog title="Modalidad de entrenamiento" busy={busy} onClose={close}>
          <div className="divide-y divide-divider">
            {(Object.keys(workoutModes) as WorkoutMode[]).map((key) => {
              const Option = icons[key]
              return (
                <button key={key} type="button" className="video-option" aria-pressed={mode === key}
                  disabled={busy || disabled} onClick={() => select(key)}>
                  <Option size={18} className="text-muted" aria-hidden="true" />
                  {workoutModes[key]}
                  {mode === key && <Check size={18} aria-hidden="true" className="ml-auto text-accent" />}
                </button>
              )
            })}
          </div>
          {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        </Dialog>
      )}
      {pending && (
        <Confirmation title={`¿Cambiar a ${workoutModes[pending.target]}?`} confirm="Cambiar y quitar progreso"
          busy={busy} onClose={close} onConfirm={() => select(pending.target, pending.lost)}>
          <LostProgress date={date} lost={pending.lost} />
        </Confirmation>
      )}
    </>
  )
}
