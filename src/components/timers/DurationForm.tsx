import { useState } from 'react'
import { useTimer } from './TimerProvider'
import { TimerSettings } from './TimerSettings'

export interface DurationOption {
  date: string
  exerciseId: string
  minutes: number
  maxMinutes?: number
}

interface DurationFormProps {
  name: string
  duration: DurationOption
  onClose: () => void
}

export function DurationForm({ name, duration, onClose }: DurationFormProps) {
  const { date, exerciseId, minutes, maxMinutes = minutes } = duration
  const [text, setText] = useState(String(minutes).replace('.', ','))
  const { start } = useTimer()
  const value = Number(text.replace(',', '.'))
  const valid = /^\d+([.,]\d+)?$/.test(text) && value >= minutes && value <= maxMinutes
  return (
    <form className="exercise-form space-y-4" onSubmit={(event) => {
      event.preventDefault()
      if (!valid) return
      start({ kind: 'duration', name, date, exerciseId }, value * 60)
      onClose()
    }}>
      {maxMinutes > minutes ? (
        <label>
          Minutos ({minutes.toLocaleString('es-ES')}–{maxMinutes.toLocaleString('es-ES')})
          <input inputMode="decimal" name="minutes" value={text} aria-invalid={!valid}
            onFocus={(event) => event.target.select()} onChange={(event) => setText(event.target.value)} />
          {!valid && <span className="text-accent">Elige una duración dentro del rango.</span>}
        </label>
      ) : (
        <p>{text} {minutes === 1 ? 'minuto' : 'minutos'}</p>
      )}
      <TimerSettings />
      <div className="flex gap-3">
        <button type="button" className="action-cancel" onClick={onClose}>Cancelar</button>
        <button type="submit" className="action-confirm" disabled={!valid}>Iniciar</button>
      </div>
    </form>
  )
}
