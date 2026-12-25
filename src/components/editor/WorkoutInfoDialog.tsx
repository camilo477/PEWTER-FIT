import { useState } from 'react'
import type { Workout } from '../../types/workout'
import { Dialog } from '../Dialog'

interface WorkoutInfoDialogProps {
  workout: Workout
  onApply: (workout: Workout) => void
  onClose: () => void
}

export function WorkoutInfoDialog({ workout, onApply, onClose }: WorkoutInfoDialogProps) {
  const creating = workout.isRest
  const [invalid, setInvalid] = useState(false)

  return (
    <Dialog title={creating ? 'Crear entrenamiento' : 'Editar información'} onClose={onClose}>
      <form
        className="exercise-form space-y-3.5"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const name = String(data.get('name') ?? '').trim()
          if (!name) {
            setInvalid(true)
            return
          }
          onApply({
            ...workout,
            id: creating ? crypto.randomUUID() : workout.id,
            isRest: false,
            name,
            location: String(data.get('location') ?? '').trim() || null,
            description: String(data.get('description') ?? '').trim(),
          })
        }}
      >
        <label>
          Nombre del entrenamiento
          <input
            name="name"
            defaultValue={creating ? '' : workout.name}
            aria-invalid={invalid}
            aria-required="true"
            onChange={() => setInvalid(false)}
          />
          {invalid && <span role="alert" className="text-accent">Escribe un nombre.</span>}
        </label>
        <label>
          Ubicación (opcional)
          <input name="location" defaultValue={creating ? '' : workout.location ?? ''} />
        </label>
        <label>
          Descripción (opcional)
          <input name="description" defaultValue={creating ? '' : workout.description} />
        </label>
        <div className="flex gap-3 pt-1.5">
          <button type="button" className="action-cancel" onClick={onClose}>Cancelar</button>
          <button type="submit" className="action-confirm">{creating ? 'Continuar' : 'Aplicar'}</button>
        </div>
      </form>
    </Dialog>
  )
}
