import { useState } from 'react'
import { exerciseRests } from '../../db/database'
import { updatePreferences } from '../../db/timers'
import type { TimerPreferences } from '../../types/timer'
import { enableAudio } from './alerts'
import { useTimer } from './TimerProvider'

const presets = [0, 30, 45, 60, 90, 120, 150, 180]

export function RestSettings({ exerciseId, seconds }: { exerciseId: string; seconds: number }) {
  const [custom, setCustom] = useState(!presets.includes(seconds))
  const [value, setValue] = useState(String(seconds || ''))
  const [error, setError] = useState('')

  async function save(duration: number) {
    setError('')
    try {
      await exerciseRests.put(duration, exerciseId)
      setCustom(!presets.includes(duration))
    } catch {
      setError('No se pudo guardar el descanso. Inténtalo de nuevo.')
    }
  }

  function commit() {
    const number = Number(value)
    if (!/^\d+$/.test(value) || number <= 0 || !Number.isSafeInteger(number * 1000 + Date.now())) {
      setError('Usa un número entero de segundos mayor que cero.')
      return
    }
    void save(number)
  }

  return (
    <>
      <div className="flex gap-2">
        <label className="flex-1">
          Descanso entre series
          <select name="rest" value={custom ? 'custom' : seconds}
            onChange={(event) => {
              const choice = event.target.value
              if (choice === 'custom') setCustom(true)
              else void save(Number(choice))
            }}>
            {presets.map((n) => <option key={n} value={n}>{n ? `${n} segundos` : 'Desactivado'}</option>)}
            <option value="custom">Personalizado</option>
          </select>
        </label>
        {custom && (
          <label className="w-24">
            Segundos
            <input name="restSeconds" inputMode="numeric" autoComplete="off" value={value}
              onChange={(event) => setValue(event.target.value)} onBlur={commit}
              onFocus={(event) => event.target.select()}
              onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} />
          </label>
        )}
      </div>
      {error && <p className="text-sm text-accent" role="alert">{error}</p>}
    </>
  )
}

export function TimerSettings({ showRest = false }: { showRest?: boolean }) {
  const { preferences } = useTimer()
  const [failed, setFailed] = useState(false)

  function option(key: keyof TimerPreferences, label: string) {
    const active = preferences[key]
    return (
      <button type="button" role="switch" aria-checked={active}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm"
        onClick={() => {
          if (key === 'sound' && !active) enableAudio()
          setFailed(false)
          updatePreferences({ [key]: !active }).catch(() => setFailed(true))
        }}>
        {label}
        <span className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 ${active ? 'bg-accent' : 'bg-control'}`}>
          <span className={`size-4 rounded-full bg-canvas motion-safe:transition-transform ${active ? 'translate-x-4' : ''}`} />
        </span>
      </button>
    )
  }

  return (
    <div className="border-t border-divider pt-3">
      <p className="text-[0.8125rem] text-muted">Para todos los ejercicios</p>
      {showRest && option('automatic', 'Descansos automáticos')}
      {option('vibration', 'Vibración')}
      {option('sound', 'Sonido')}
      {failed && <p role="alert" className="text-sm text-accent">No se pudo guardar la preferencia. Inténtalo de nuevo.</p>}
    </div>
  )
}
