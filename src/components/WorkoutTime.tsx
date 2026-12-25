import { useEffect, useState } from 'react'
import { formatDate, localDate } from '../localDate'
import { elapsedTime, formatDuration } from '../stopwatch'
import type { WorkoutStopwatch } from '../types/workout'
import { Dialog } from './Dialog'
import { Confirmation } from './editor/RoutineDialog'
import { useTimer } from './timers/TimerProvider'

export function ElapsedTime({ watch }: { watch: WorkoutStopwatch }) {
  const [now, setNow] = useState(Date.now)
  const resumedAt = watch.status === 'running' ? watch.resumedAt : undefined
  const elapsedMs = watch.elapsedMs

  useEffect(() => {
    if (resumedAt === undefined) return
    let timeout: number
    const refresh = () => {
      window.clearTimeout(timeout)
      const current = Date.now()
      setNow(current)
      if (!document.hidden) {
        const elapsed = elapsedMs + Math.max(0, current - resumedAt)
        timeout = window.setTimeout(refresh, 1000 - elapsed % 1000)
      }
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [resumedAt, elapsedMs])

  return (
    <span role="timer" aria-label="Tiempo de entrenamiento" className="text-base font-semibold tabular-nums">
      {formatDuration(elapsedTime(watch, now))}
    </span>
  )
}

interface FinishProps {
  date: string
  pending: number
  busy: boolean
  error: string
  onClose: () => void
  onFinish: () => void
}

export function FinishWorkoutDialog({ date, pending, busy, error, onClose, onFinish }: FinishProps) {
  const { timer } = useTimer()
  return (
    <Confirmation title="¿Finalizar entrenamiento?" confirm="Finalizar" cancel="Continuar entrenando"
      busy={busy} onClose={onClose} onConfirm={onFinish}>
      {pending > 0 && (
        <p className="text-sm text-muted">
          {pending === 1 ? 'Queda un ejercicio pendiente.' : `Quedan ${pending} ejercicios pendientes.`}
        </p>
      )}
      {timer?.kind === 'set' && timer.date === date && (
        <p className="text-sm text-muted">Podrás confirmar la serie cronometrada al cerrar el resumen.</p>
      )}
      {error && <p role="alert" className="text-sm text-accent">{error}</p>}
    </Confirmation>
  )
}

interface SessionSummaryProps {
  name: string
  date: string
  elapsedMs: number
  completed: number
  total: number
  completedSets: number
  onClose: () => void
}

export function SessionSummary({ name, date, elapsedMs, completed, total, completedSets, onClose }: SessionSummaryProps) {
  return (
    <Dialog title="Entrenamiento finalizado" hideCloseButton onClose={onClose}>
      <div>
        <p className="font-medium wrap-anywhere">{name}</p>
        <time dateTime={date} className="text-sm text-muted">{formatDate(localDate(date))}</time>
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-3 border-t border-divider pt-4 text-sm tabular-nums">
        <dt className="text-muted">Duración</dt>
        <dd className="text-right font-semibold">{formatDuration(elapsedMs)}</dd>
        <dt className="text-muted">Ejercicios</dt>
        <dd className="text-right font-medium">{completed} de {total}</dd>
        <dt className="text-muted">Series completadas</dt>
        <dd className="text-right font-medium">{completedSets || 'Sin registrar'}</dd>
      </dl>
      <button className="action-cancel w-full" onClick={onClose}>Cerrar</button>
    </Dialog>
  )
}
