import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { StrengthExercise } from '../../db/strength'
import { localDate } from '../../localDate'
import { Dialog } from '../Dialog'

interface PickerProps {
  exercises: StrengthExercise[]
  selected: StrengthExercise
  mode?: string
  onSelect: (id: string) => void
}

function searchable(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

function description(exercise: StrengthExercise, exercises: StrengthExercise[]) {
  if (!exercises.some((item) => item.name === exercise.name && item.id !== exercise.id)) return
  const date = exercise.date && localDate(exercise.date).toLocaleDateString('es-ES', { dateStyle: 'medium' })
  return [exercise.workout, date].filter(Boolean).join(' · ')
}

export function ExercisePicker({ exercises, selected, mode, onSelect }: PickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const query = searchable(search.trim())
  const results = exercises.filter(({ name }) => searchable(name).includes(query))
  const detail = description(selected, exercises)

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={`Elegir ejercicio, ${selected.name}`}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-surface px-4 py-2 text-left font-medium hover:bg-divider"
        onClick={() => { setSearch(''); setOpen(true) }}>
        <span className="wrap-anywhere">
          {selected.name}
          {(detail || mode) && (
            <span className="mt-0.5 block text-[0.8125rem] font-normal text-muted">
              {[detail, mode].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
        <ChevronDown size={18} className="shrink-0 text-muted" aria-hidden="true" />
      </button>
      {open && (
        <Dialog title="Elegir ejercicio" onClose={() => setOpen(false)}>
          <div className="exercise-form">
            <input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <div className="max-h-[52dvh] divide-y divide-divider overflow-y-auto overscroll-contain">
            {results.map((exercise) => {
              const source = description(exercise, exercises)
              return (
                <button key={exercise.id} type="button" aria-pressed={selected.id === exercise.id}
                  className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-[0.9375rem] aria-pressed:text-accent"
                  onClick={() => { onSelect(exercise.id); setOpen(false) }}>
                  <span className="wrap-anywhere">
                    {exercise.name}
                    {source && <span className="block text-sm text-muted">{source}</span>}
                  </span>
                  {selected.id === exercise.id && <Check size={18} className="shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
            {!results.length && <p className="py-3 text-sm text-muted">No hay ejercicios con ese nombre.</p>}
          </div>
        </Dialog>
      )}
    </>
  )
}
