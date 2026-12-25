import { useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { saveWorkoutSession } from '../../db/workoutSessions'
import { categories, fieldsFor } from '../../editor/exerciseForm'
import { applyExercise, draftError, removeExercise, replaceGroup } from '../../editor/workoutDraft'
import { formatDate } from '../../localDate'
import type { Category, Exercise, ExerciseGroup, Workout } from '../../types/workout'
import { Dialog } from '../Dialog'
import { EditorGroup } from './EditorGroup'
import { ExerciseForm } from './ExerciseForm'

type EditorDialog =
  | { type: 'form'; category: Category; exercise?: Exercise }
  | { type: 'remove'; exercise: Exercise }
  | { type: 'discard' }

interface WorkoutEditorProps {
  date: string
  workout: Workout
  onClose: () => void
}

function editableValues(groups: ExerciseGroup[]) {
  return JSON.stringify(groups.flatMap((group) =>
    group.exercises.map((exercise) => [exercise.id, fieldsFor(group.id, exercise)]),
  ))
}

export function WorkoutEditor({ date, workout, onClose }: WorkoutEditorProps) {
  const [groups, setGroups] = useState(() => structuredClone(workout.groups))
  const [dialog, setDialog] = useState<EditorDialog>()
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const dirty = editableValues(groups) !== editableValues(workout.groups)
  const missing = categories.find((id) => !groups.some((group) => group.id === id))
  const error = draftError(groups)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function closeDialog() {
    setDialog(undefined)
  }

  async function save() {
    if (saving || error) return
    setSaving(true)
    setSaveFailed(false)
    try {
      await saveWorkoutSession(date, { ...workout, groups })
      onClose()
    } catch {
      setSaveFailed(true)
      setSaving(false)
    }
  }

  return (
    <main className="page-width">
      <header className="border-b border-divider pb-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <Pencil size={16} aria-hidden="true" className="text-accent" />
          <span className="font-medium">Editando</span>
          <span className="text-muted">· Solo para esta fecha</span>
        </div>
        <h1 className="text-[1.75rem]/9 font-bold tracking-[-0.035em]">{workout.name}</h1>
        <time dateTime={date} className="mt-1 block text-sm text-muted">
          {formatDate(new Date(`${date}T12:00:00`))}
        </time>
      </header>
      <fieldset disabled={saving} className="mt-5 min-w-0 space-y-6 pb-7">
        {groups.map((group) => (
          <EditorGroup
            key={group.id}
            group={group}
            onAdd={() => setDialog({ type: 'form', category: group.id })}
            onEdit={(exercise) => setDialog({ type: 'form', category: group.id, exercise })}
            onRemove={(exercise) => setDialog({ type: 'remove', exercise })}
            onReorder={(items) => setGroups(replaceGroup(groups, group.id, items))}
          />
        ))}
        {missing && (
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-primary"
            onClick={() => setDialog({ type: 'form', category: missing })}
          >
            <Plus size={18} aria-hidden="true" />
            {groups.length ? 'Agregar en otra categoría' : 'Agregar ejercicio'}
          </button>
        )}
      </fieldset>
      {(error || saveFailed) && (
        <p role="alert" className="sticky bottom-(--nav-space) bg-canvas py-3 text-center text-sm text-accent">
          {error ?? 'No se pudo guardar. Tu borrador sigue aquí. Inténtalo de nuevo.'}
        </p>
      )}
      <footer className="bottom-nav fixed inset-x-0 bottom-0 border-t border-divider">
        <div className="page-width flex min-h-(--nav-height) items-center gap-3">
          <button
            className="action-cancel"
            disabled={saving}
            onClick={() => dirty ? setDialog({ type: 'discard' }) : onClose()}
          >
            Cancelar
          </button>
          <button className="action-confirm" disabled={saving || !!error} onClick={save}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </footer>
      {dialog?.type === 'form' && (
        <ExerciseForm
          category={dialog.category}
          exercise={dialog.exercise}
          onClose={closeDialog}
          onApply={(next) => {
            setGroups(applyExercise(groups, next, dialog.exercise))
            closeDialog()
          }}
        />
      )}
      {dialog?.type === 'remove' && (
        <Dialog title={`¿Quitar ${dialog.exercise.name} de este entrenamiento?`} onClose={closeDialog}>
          <div className="flex gap-3">
            <button className="action-cancel" onClick={closeDialog}>Cancelar</button>
            <button
              className="action-confirm"
              onClick={() => {
                setGroups(removeExercise(groups, dialog.exercise))
                closeDialog()
              }}
            >
              Quitar ejercicio
            </button>
          </div>
        </Dialog>
      )}
      {dialog?.type === 'discard' && (
        <Dialog title="¿Descartar los cambios?" onClose={closeDialog}>
          <div className="flex gap-3">
            <button className="action-cancel" onClick={closeDialog}>Seguir editando</button>
            <button className="action-confirm" onClick={onClose}>Descartar</button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
