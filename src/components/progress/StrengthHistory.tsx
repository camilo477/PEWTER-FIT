import { ChevronDown, ChevronRight } from 'lucide-react'
import { localDate } from '../../localDate'
import { setText, type StrengthTrend } from '../../strength'

interface HistoryProps {
  trend: StrengthTrend
  onOpen: (date: string) => void
}

const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' })

export function StrengthHistory({ trend, onOpen }: HistoryProps) {
  return (
    <section className="mt-6 pb-5">
      <h3 className="mb-1 text-base font-semibold tracking-tight">Historial</h3>
      <div className="divide-y divide-divider tabular-nums">
        {trend.sessions.map((session) => (
          <details key={session.date} className="group">
            <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 text-sm">
              <time dateTime={session.date} className="mr-auto text-muted">{dateFormat.format(localDate(session.date))}</time>
              <span className="text-right font-medium">{setText(trend, session)}</span>
              <ChevronDown size={16} className="shrink-0 text-muted group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ol className="space-y-2 pr-7 text-sm">
              {session.sets.map((set) => (
                <li key={set.number} className="flex justify-between gap-3">
                  <span className="text-muted">Serie {set.number}</span>
                  <span>{setText(trend, session, set)}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="mt-1 mb-2 flex min-h-11 w-full items-center justify-between text-sm font-medium text-accent"
              onClick={() => onOpen(session.date)}>
              Ver entrenamiento <ChevronRight size={16} aria-hidden="true" />
            </button>
          </details>
        ))}
      </div>
    </section>
  )
}
