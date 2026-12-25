import { useLayoutEffect, useRef, useState } from 'react'
import { formatPace } from '../../cardio'
import { localDate } from '../../localDate'

const axisValue = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

interface ChartPoint {
  id: string
  date: string
  value: number
  result: string
  caption: string
}

interface ChartProps {
  data: ChartPoint[]
  label: string
  unit: 'kg' | 'lb' | 'reps' | 's' | 'km' | 'min/km' | 'cm'
  inverted?: boolean
  selectedId?: string
  onSelect?: (id?: string) => void
}

function scale(values: number[], whole: boolean) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const flat = axisValue.format(high) === axisValue.format(low)
  const interval = flat ? Math.max(1, high * 0.1) : (high - low) / 2
  const step = whole ? Math.ceil(interval) : Math.max(0.01, interval)
  const bottom = flat ? Math.max(0, low - step) : low
  return [bottom, bottom + step, bottom + step * 2] as [number, number, number]
}

export function ProgressChart({ data, label, unit, inverted, selectedId, onSelect }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  const [selected, setSelected] = useState<string>()
  useLayoutEffect(() => {
    const element = ref.current!
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const rows = [...data].reverse()
  const pace = unit === 'min/km'
  const labels = scale(rows.map((row) => row.value), unit === 'reps' || pace)
  // Los ritmos más rápidos y las distancias restantes más cortas se muestran arriba.
  if (pace || inverted) labels.reverse()
  const axis = labels.map((value) => pace ? formatPace(value) : `${axisValue.format(value)} ${unit}`)
  const left = Math.max(...axis.map((text) => text.length)) * 7 + 12
  const right = width - 8
  const start = localDate(rows[0]!.date).getTime()
  const end = localDate(rows.at(-1)!.date).getTime()
  // En cardio cada recorrido tiene su propio espacio, incluso si todos son del mismo día.
  const byRoute = pace || unit === 'km'
  const points = rows.map((row, i) => ({
    row,
    x: left + (right - left) * (byRoute ? i / (rows.length - 1) : (localDate(row.date).getTime() - start) / (end - start)),
    y: 145 - 128 * (row.value - labels[0]) / (labels[2] - labels[0]),
  }))
  const current = points.findIndex(({ row }) => row.id === (selected ?? selectedId))
  const index = current < 0 ? points.length - 1 : current
  const point = points[index]!
  const result = `${localDate(point.row.date).toLocaleDateString('es-ES', { dateStyle: 'medium' })} · ${point.row.result}`
  const multipleYears = rows[0]!.date.slice(0, 4) !== rows.at(-1)!.date.slice(0, 4)
  const dateFormat = new Intl.DateTimeFormat('es-ES', multipleYears
    ? { dateStyle: 'short' } : { day: 'numeric', month: 'short' })
  const spacing = multipleYears ? 86 : 66
  let previousLabel = -Infinity

  function select(id?: string) {
    setSelected(id)
    if (id !== selectedId) onSelect?.(id)
  }

  function selectNearest(clientX: number) {
    const x = clientX - ref.current!.getBoundingClientRect().left
    const nearest = points.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)
    select(nearest.row.id)
  }

  return (
    <div ref={ref} role="slider" tabIndex={0} aria-label={`Evolución · ${label}`}
      aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={index + 1}
      aria-valuetext={`${result} · ${point.row.caption}`} className="relative my-3 cursor-crosshair touch-pan-y select-none"
      onPointerDown={(event) => {
        event.currentTarget.focus({ preventScroll: true })
        selectNearest(event.clientX)
      }}
      onPointerMove={(event) => { if (event.buttons) selectNearest(event.clientX) }}
      onBlur={() => setSelected(undefined)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') return select(undefined)
        const steps: Record<string, number> = {
          ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
          Home: 0, End: points.length - 1,
        }
        const next = steps[event.key]
        if (next === undefined) return
        event.preventDefault()
        select(points[Math.max(0, Math.min(next, points.length - 1))]!.row.id)
      }}>
      <svg aria-hidden="true" width="100%" height="182" className="text-xs tabular-nums">
        {axis.map((text, i) => (
          <g key={i} transform={`translate(0 ${145 - i * 64})`}>
            <text x={left - 12} y="4" textAnchor="end" className="fill-muted">{text}</text>
            <line x1={left} x2={right} stroke="var(--color-divider)" />
          </g>
        ))}
        <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')}
          fill="none" className="stroke-accent" strokeWidth="2.25" strokeLinejoin="round" />
        {points.map(({ x, y, row }, i) => {
          const last = i === points.length - 1
          const newDate = row.date !== rows[i - 1]?.date && row.date !== rows.at(-1)!.date
          const show = start !== end && (last || i === 0 || (newDate && x - previousLabel >= spacing && right - x >= spacing * 1.5))
          if (show) previousLabel = x
          const highlighted = i === current
          return (
            <g key={row.id}>
              <circle cx={x} cy={y} r={highlighted ? 5 : 3.5}
                className={highlighted ? 'fill-primary stroke-accent' : 'fill-accent stroke-canvas'} strokeWidth={1.5} />
              {show && <text x={x} y="174" textAnchor={last ? 'end' : 'middle'}
                className="fill-muted">{dateFormat.format(localDate(row.date))}</text>}
            </g>
          )
        })}
        {start === end && (
          <text x={(left + right) / 2} y="174" textAnchor="middle" className="fill-muted">
            {dateFormat.format(localDate(point.row.date))}
          </text>
        )}
      </svg>
      {current >= 0 && selected && (
        <div className="pointer-events-none absolute inset-x-0 flex"
          style={{ top: point.y > 82 ? 0 : 94, justifyContent: point.x < width / 2 ? 'start' : 'end' }}>
          <div className="rounded-lg border border-divider bg-surface px-3 py-2 text-[0.8125rem]">
            <p className="font-medium tabular-nums">{result}</p>
            <p className="text-muted">{point.row.caption}</p>
          </div>
        </div>
      )}
    </div>
  )
}
