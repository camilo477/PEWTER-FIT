import { ChevronLeft, ChevronRight } from 'lucide-react'
import { datesInMonth, dayStatus, moveMonth, statusLabels, type CalendarDay } from '../calendar'
import { ElapsedTime } from '../components/WorkoutTime'
import { useCalendar } from '../hooks/useCalendar'
import { formatDate, localDate } from '../localDate'

const indicators = ['complete', 'partial', 'missing', 'rest'] as const
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
type Status = keyof typeof statusLabels

function Indicator({ status }: { status?: Status }) {
  return <span className="calendar-dot" data-status={status} aria-hidden="true" />
}

interface DetailProps {
  day: CalendarDay
  status: Status
  onOpen: (date: string) => void
}

function DayDetail({ day, status, onOpen }: DetailProps) {
  const { date, name, location, count, total, completedSets, stopwatch, isRest } = day
  const hasActivity = status === 'complete' || status === 'partial'
  const label = localDate(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <section aria-labelledby="selected-day" className="pt-4 pb-5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[0.8125rem] text-muted">
        <time dateTime={date}>{label.charAt(0).toUpperCase() + label.slice(1)}</time>
        {!isRest && status !== 'planned' && (
          <span className="flex items-center gap-1.5">
            {status !== 'pending' && <Indicator status={status} />}
            {statusLabels[status]}
          </span>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 wrap-anywhere">
        <h2 id="selected-day" className="text-lg/7 font-semibold tracking-tight">{name}</h2>
        {!isRest && location && <span className="text-sm text-muted">{location}</span>}
      </div>
      {hasActivity ? (
        <dl className="mt-3 flex flex-wrap justify-between gap-x-2 gap-y-3 text-xs text-muted tabular-nums">
          <div>
            <dt>Duración</dt>
            <dd className="mt-1 text-sm/6 text-primary">
              {stopwatch ? <ElapsedTime watch={stopwatch} /> : 'Sin registrar'}
            </dd>
          </div>
          <div>
            <dt>Ejercicios</dt>
            <dd className="mt-1 text-base font-semibold text-primary">{count} de {total}</dd>
          </div>
          <div>
            <dt>Series registradas</dt>
            <dd className="mt-1 text-sm/6 text-primary">
              {completedSets ? <span className="text-base font-semibold">{completedSets}</span> : 'Sin registrar'}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-1 text-sm text-muted">
          {isRest ? 'No tienes ejercicios programados.' :
            total === 1 ? '1 ejercicio programado.' : `${total} ejercicios programados.`}
        </p>
      )}
      <button type="button" onClick={() => onOpen(date)}
        className="mt-4 flex min-h-12 w-full items-center justify-between rounded-xl bg-surface px-4 text-sm font-medium text-accent hover:bg-divider">
        {isRest ? 'Ver planificación' : 'Ver entrenamiento'}
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </section>
  )
}

interface CalendarScreenProps {
  today: string
  selected: string
  onSelect: (date: string) => void
  onOpen: (date: string) => void
}

export function CalendarScreen({ today, selected, onSelect, onOpen }: CalendarScreenProps) {
  const month = selected.slice(0, 7)
  const { days, trackingStart, failed, retry } = useCalendar(month, today)
  const dates = datesInMonth(month)
  const first = localDate(dates[0]!)
  const offset = (first.getDay() + 6) % 7
  const monthName = first.toLocaleDateString('es-ES', { month: 'long' })
  const ready = !!days && trackingStart !== undefined && !failed
  const detail = ready ? days[dates.indexOf(selected)] : undefined

  return (
    <>
      <header>
        <h1 className="text-2xl font-bold tracking-[-0.045em]">Calendario</h1>
        <div className="mt-3 mb-2 flex items-center justify-between">
          <h2 id="visible-month" aria-live="polite" className="text-lg font-semibold tracking-tight">
            {monthName.charAt(0).toUpperCase() + monthName.slice(1)} {first.getFullYear()}
          </h2>
          <div className="-mr-2 flex items-center text-muted">
            <button type="button" disabled={selected === today} className="size-11 rounded-xl text-sm font-medium text-accent disabled:text-muted"
              onClick={() => onSelect(today)}>Hoy</button>
            <button className="icon-button" aria-label="Mes anterior" onClick={() => onSelect(moveMonth(selected, -1))}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button className="icon-button" aria-label="Mes siguiente" onClick={() => onSelect(moveMonth(selected, 1))}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div role="group" aria-labelledby="visible-month" aria-busy={!ready && !failed}
        className="grid grid-cols-7 text-center tabular-nums">
        {weekdays.map((label) => (
          <span key={label} aria-hidden="true" className="pb-1.5 text-[0.8125rem] text-muted">{label}</span>
        ))}
        {dates.map((date, index) => {
          const status = ready ? dayStatus(days[index]!, today, trackingStart) : undefined
          return (
            <button type="button" key={date} className="calendar-day"
              style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
              aria-current={date === today ? 'date' : undefined}
              aria-pressed={date === selected}
              aria-label={`${formatDate(localDate(date))}${status ? ', ' + statusLabels[status] : ''}`}
              onClick={() => onSelect(date)}>
              <span>
                {index + 1}
                <Indicator status={status} />
              </span>
            </button>
          )
        })}
      </div>

      <ul aria-label="Estados del calendario"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-divider pb-4 text-xs text-muted">
        {indicators.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <Indicator status={status} />
            {statusLabels[status]}
          </li>
        ))}
      </ul>

      {failed ? (
        <div role="alert" className="flex items-center justify-between gap-2 py-3 text-sm">
          No se pudo cargar el calendario.
          <button className="min-h-11 font-medium text-accent" onClick={retry}>Reintentar</button>
        </div>
      ) : detail && trackingStart !== undefined ? (
        <DayDetail day={detail} status={dayStatus(detail, today, trackingStart)} onOpen={onOpen} />
      ) : (
        <p role="status" className="min-h-40 pt-4 text-sm text-muted">Cargando calendario…</p>
      )}
    </>
  )
}
