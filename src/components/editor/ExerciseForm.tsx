import { useState } from 'react'
import {
  buildExercise, categories, categoryNames, fieldsFor, kinds, validateFields,
  type Kind,
} from '../../editor/exerciseForm'
import type { Category, Exercise, Per } from '../../types/workout'
import { Dialog } from '../Dialog'

interface ExerciseFormProps {
  category: Category
  exercise?: Exercise
  onApply: (exercise: Exercise) => void
  onClose: () => void
}

const minimumLabels = {
  reps: 'Repeticiones',
  time: 'Segundos',
  duration: 'Minutos',
  distance: 'Distancia en kilómetros',
}

export function ExerciseForm({ category, exercise, onApply, onClose }: ExerciseFormProps) {
  const [fields, setFields] = useState(() => fieldsFor(category, exercise))
  const [submitted, setSubmitted] = useState(false)
  const errors = validateFields(fields)
  const hasSets = fields.kind === 'reps' || fields.kind === 'time'

  function changeKind(kind: Kind) {
    setSubmitted(false)
    setFields({ ...fields, kind, min: '', max: '' })
  }

  function input(key: 'name' | 'sets' | 'min' | 'max', label: string) {
    const integer = key === 'sets' || fields.kind === 'reps'
    const error = submitted && errors[key]
    return (
      <label>
        {label}
        <input
          name={key}
          autoComplete="off"
          inputMode={key === 'name' ? 'text' : integer ? 'numeric' : 'decimal'}
          value={fields[key]}
          onChange={(event) => setFields({ ...fields, [key]: event.target.value })}
          aria-invalid={!!error}
          aria-describedby={error ? `error-${key}` : undefined}
        />
        {error && <span id={`error-${key}`} role="alert" className="text-accent">{error}</span>}
      </label>
    )
  }

  return (
    <Dialog title={exercise ? 'Editar ejercicio' : 'Agregar ejercicio'} onClose={onClose}>
      <form
        className="exercise-form space-y-3.5"
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
          if (Object.keys(errors).length === 0) onApply(buildExercise(fields, exercise))
        }}
      >
        {input('name', 'Nombre del ejercicio')}
        <label>
          Categoría
          <select
            name="category"
            value={fields.category}
            onChange={(event) => setFields({ ...fields, category: event.target.value as Category })}
          >
            {categories.map((id) => <option key={id} value={id}>{categoryNames[id]}</option>)}
          </select>
        </label>
        <label>
          Tipo de medición
          <select name="kind" value={fields.kind} onChange={(e) => changeKind(e.target.value as Kind)}>
            {Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {hasSets && (
          <div className="grid grid-cols-2 gap-3">
            {input('sets', 'Series')}
            <label>
              Modalidad
              <select
                name="per"
                value={fields.per}
                onChange={(event) => setFields({ ...fields, per: event.target.value as Per | '' })}
              >
                <option value="">Normal</option>
                <option value="side">Por lado</option>
                <option value="leg">Por pierna</option>
              </select>
            </label>
          </div>
        )}
        {fields.kind !== 'check' && (
          <div className={fields.kind === 'distance' ? '' : 'grid grid-cols-2 gap-3'}>
            {input('min', minimumLabels[fields.kind])}
            {fields.kind !== 'distance' && input('max', 'Máximo (opcional)')}
          </div>
        )}
        <div className="flex gap-3 pt-1.5">
          <button type="button" className="action-cancel" onClick={onClose}>Cancelar</button>
          <button type="submit" className="action-confirm">{exercise ? 'Aplicar' : 'Agregar'}</button>
        </div>
      </form>
    </Dialog>
  )
}
