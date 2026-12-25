import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { localDate } from '../../localDate'
import { clockText, remaining } from '../../timer'
import type { SetTimer, Timer } from '../../types/timer'
import { useTimer } from './TimerProvider'

interface BarProps {
  date?: string
  blocked: boolean
  unavailableTimer?: string
  onConfirm: (timer: SetTimer, amount: number) => void
}

// El único componente que vuelve a dibujarse cada segundo.
function Clock({ timer }: { timer: Timer }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (timer.status !== 'running') return
    let timeout: number
    const tick = () => {
      window.clearTimeout(timeout)
      const current = Date.now()
      setNow(current)
      const left = remaining(timer, current)
      if (left > 0) timeout = window.setTimeout(tick, left % 1000 || 1000)
    }
    tick()
    window.addEventListener('pageshow', tick)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('pageshow', tick)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [timer])

  return (
    <span role="timer" className="shrink-0 text-xl font-semibold text-accent tabular-nums">
      {clockText(remaining(timer, now))}
    </span>
  )
}

function PauseButton({ paused }: { paused: boolean }) {
  const { control } = useTimer()
  const Icon = paused ? Play : Pause
  return (
    <button className="flex min-h-11 items-center justify-center gap-1.5" onClick={() => control(paused ? 'resume' : 'pause')}>
      <Icon size={15} aria-hidden="true" />
      {paused ? 'Continuar' : 'Pausar'}
    </button>
  )
}

function ConfirmSet({ timer, blocked, unavailableTimer, onConfirm }: BarProps & { timer: SetTimer }) {
  const { control } = useTimer()
  const performed = timer.remainingMs === 0 ? timer.durationMs / 1000 :
    Math.max(1, Math.round((timer.durationMs - timer.remainingMs) / 1000))
  const [seconds, setSeconds] = useState(String(performed).replace('.', ','))
  const amount = Number(seconds.replace(',', '.'))
  const valid = /^\d+([.,]\d+)?$/.test(seconds) && amount > 0 && amount <= Number.MAX_SAFE_INTEGER

  if (timer.id === unavailableTimer) {
    return (
      <div role="alert" className="flex items-center justify-between gap-2">
        La serie ya no está disponible.
        <button onClick={() => control('cancel')}>Cerrar</button>
      </div>
    )
  }
  return (
    <>
      <div className="flex items-center justify-between gap-2 pb-1">
        <label className="flex items-center gap-1.5">
          <input aria-label="Segundos realizados" className="series-value w-16" inputMode="decimal"
            value={seconds} onChange={(event) => setSeconds(event.target.value)} onFocus={(event) => event.target.select()}
            aria-invalid={!valid} />
          <span className="text-muted">s</span>
        </label>
        {timer.per && !timer.otherSide && (
          <button onClick={() => control('repeat')}>{timer.per === 'side' ? 'Otro lado' : 'Otra pierna'}</button>
        )}
        <button className="font-semibold text-accent disabled:opacity-50" disabled={blocked || !valid}
          onClick={() => onConfirm(timer, amount)}>Confirmar serie</button>
        <button className="icon-button -mr-2 text-muted" aria-label="Cancelar temporizador" onClick={() => control('cancel')}>
          <X size={18} />
        </button>
      </div>
      {!valid && <p role="alert" className="pb-2 text-accent">Escribe una duración positiva en segundos.</p>}
    </>
  )
}

function TimerControls({ timer, ...props }: BarProps & { timer: Timer }) {
  const { control } = useTimer()
  const rest = timer.kind === 'rest'
  const finished = timer.status === 'finished'
  const date = timer.date !== props.date ? localDate(timer.date).toLocaleDateString('es-ES', { dateStyle: 'medium' }) : ''
  const side = timer.kind === 'set' && timer.per && (timer.per === 'side'
    ? timer.otherSide ? 'Otro lado' : 'Por lado'
    : timer.otherSide ? 'Otra pierna' : 'Por pierna')
  const label = rest ? 'Descanso' : timer.name
  const context = [timer.kind === 'set' && `Serie ${timer.number}`, side, date].filter(Boolean).join(' · ')

  return (
    <>
      <div className="flex items-center justify-between gap-2 pt-2">
        <div className="min-w-0">
          <p role="status" className="truncate font-semibold">
            {finished ? rest ? 'Descanso terminado' : 'Tiempo terminado' : label}
          </p>
          <div className="flex flex-wrap gap-x-1 text-[0.8125rem] text-muted">
            {(finished || rest) && <span className="truncate">{timer.name}</span>}
            {context && <span>{context}</span>}
          </div>
        </div>
        <Clock timer={timer} />
      </div>
      {finished ? (
        timer.kind === 'set' ? <ConfirmSet timer={timer} {...props} /> : <div className="h-2.5" />
      ) : (
        <div className="flex items-center justify-between gap-1 font-medium">
          {rest ? (
            <>
              <button onClick={() => control('subtract')} aria-label="Restar 15 segundos">−15 s</button>
              <PauseButton paused={timer.status === 'paused'} />
              <button onClick={() => control('add')} aria-label="Añadir 15 segundos">+15 s</button>
              <button className="text-muted" onClick={() => control('cancel')}>Omitir</button>
            </>
          ) : (
            <>
              <PauseButton paused={timer.status === 'paused'} />
              <button className="icon-button" aria-label="Reiniciar temporizador" onClick={() => control('restart')}>
                <RotateCcw size={17} />
              </button>
              <button className="text-accent" onClick={() => control('finish')}>Finalizar</button>
              <button className="text-muted" onClick={() => control('cancel')}>Cancelar</button>
            </>
          )}
        </div>
      )}
    </>
  )
}

export function TimerBar(props: BarProps) {
  const { timer, error, clearError } = useTimer()
  const ref = useRef<HTMLElement>(null)
  const visible = !!timer || !!error

  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const root = document.documentElement
    const revealInput = () => {
      const field = document.activeElement
      if (field instanceof HTMLInputElement && field.closest('main') && !field.closest('dialog') &&
          field.getBoundingClientRect().bottom > bar.getBoundingClientRect().top) {
        field.scrollIntoView({ block: 'center' })
      }
    }
    const adjust = () => {
      root.style.setProperty('--timer-height', bar.offsetHeight + 'px')
      revealInput()
    }
    const observer = new ResizeObserver(adjust)
    observer.observe(bar)
    adjust()
    window.addEventListener('resize', revealInput)
    document.addEventListener('focusin', revealInput)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--timer-height')
      window.removeEventListener('resize', revealInput)
      document.removeEventListener('focusin', revealInput)
    }
  }, [visible])

  if (!visible) return null
  return (
    <aside aria-label="Temporizador" ref={ref} className="timer-bar fixed inset-x-0 border-y border-divider bg-surface text-sm">
      <div className="page-width">
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3">
            {error}<button className="text-accent" onClick={clearError}>Cerrar</button>
          </div>
        )}
        {timer && <TimerControls key={timer.id} timer={timer} {...props} />}
      </div>
    </aside>
  )
}

export function VideoTimer() {
  const { timer } = useTimer()
  if (!timer) return null
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="truncate">{timer.kind === 'rest' ? 'Descanso' : timer.name}</span>
      {timer.status === 'finished' ? <span role="status">Tiempo terminado</span> : (
        <Clock timer={timer} />
      )}
      {timer.status !== 'finished' && <PauseButton paused={timer.status === 'paused'} />}
    </div>
  )
}
