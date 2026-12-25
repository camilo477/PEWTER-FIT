import { week } from '../data/demo'

export function TodayHeader() {
  return (
    <header className="border-b border-divider pb-5">
      <p className="text-2xl font-bold tracking-[-0.045em]">
        Pewter <span className="text-accent">Fit</span>
      </p>
      <time dateTime="2027-01-04" className="mt-1 block text-sm text-muted">
        Lunes, 4 de enero de 2027
      </time>
      <ol aria-label="Semana del 4 al 10 de enero" className="mt-5 flex justify-between">
        {week.map(({ day, label }) => (
          <li
            key={day}
            aria-current={day === 4 ? 'date' : undefined}
            className="weekday flex flex-col items-center justify-center gap-1 rounded-2xl"
          >
            <span className="text-[0.8125rem] font-medium">{label}</span>
            <span className="text-lg/6 font-semibold tabular-nums">{day}</span>
          </li>
        ))}
      </ol>
    </header>
  )
}
