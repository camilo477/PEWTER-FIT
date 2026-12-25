import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { exerciseDetails } from '../../exercises'
import type { Exercise, ExerciseGroup } from '../../types/workout'
import { GroupHeading } from '../ExerciseSection'

interface RowActions {
  onEdit: (exercise: Exercise) => void
  onRemove: (exercise: Exercise) => void
}

interface EditorGroupProps extends RowActions {
  group: ExerciseGroup
  onAdd: () => void
  onReorder: (items: Exercise[]) => void
}

function EditorRow({ exercise, onEdit, onRemove }: RowActions & { exercise: Exercise }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, items } =
    useSortable({ id: exercise.id, attributes: { roleDescription: 'control de orden' } })
  const details = exerciseDetails(exercise)

  return (
    <li
      ref={setNodeRef}
      className={`flex items-center motion-reduce:transition-none! ${isDragging ? 'relative z-10 rounded-xl bg-divider' : ''}`}
      style={{ transform: transform ? `translateY(${transform.y}px)` : undefined, transition }}
    >
      {items.length > 1 && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          className="icon-button -ml-3 cursor-grab touch-none select-none text-muted active:cursor-grabbing"
          aria-label={`Mover ${exercise.name}`}
        >
          <GripVertical size={18} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg py-3 text-left"
        aria-label={`Editar ${exercise.name}`}
        onClick={() => onEdit(exercise)}
      >
        <span className="flex min-w-0 flex-col gap-1 wrap-anywhere">
          <span className="text-base/5 font-medium tracking-[-0.015em]">{exercise.name}</span>
          {details && <span className="text-sm/5 text-muted">{details}</span>}
        </span>
        <Pencil size={16} className="mr-2 shrink-0 text-muted" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Quitar ${exercise.name}`}
        className="icon-button -mr-2 text-muted"
        onClick={() => onRemove(exercise)}
      >
        <Trash2 size={17} aria-hidden="true" />
      </button>
    </li>
  )
}

export function EditorGroup({ group, onAdd, onReorder, onEdit, onRemove }: EditorGroupProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const items = group.exercises
  const index = (id: string | number) => items.findIndex((item) => item.id === id)

  return (
    <section aria-labelledby={group.id}>
      <GroupHeading group={group} />
      <div className="rounded-2xl bg-surface px-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          accessibility={{
            screenReaderInstructions: {
              draggable: 'Pulsa espacio para mover, usa las flechas arriba y abajo y pulsa espacio para soltar. Escape cancela.',
            },
            announcements: {
              onDragStart: ({ active }) => `Moviendo ${items[index(active.id)]?.name}.`,
              onDragOver: ({ over }) => over ? `Posición ${index(over.id) + 1} de ${items.length}.` : undefined,
              onDragEnd: ({ over }) => over ? `Posición final ${index(over.id) + 1}.` : 'Sin cambios.',
              onDragCancel: () => 'Movimiento cancelado.',
            },
          }}
          onDragEnd={({ active, over }) => {
            if (over && active.id !== over.id) onReorder(arrayMove(items, index(active.id), index(over.id)))
          }}
        >
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            <ul className="divide-y divide-divider">
              {items.map((exercise) => (
                <EditorRow key={exercise.id} exercise={exercise} onEdit={onEdit} onRemove={onRemove} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <button
          type="button"
          className="flex min-h-12 w-full items-center gap-2 border-t border-divider text-sm font-medium text-accent"
          aria-label={`Agregar ejercicio en ${group.name}`}
          onClick={onAdd}
        >
          <Plus size={17} aria-hidden="true" /> Agregar ejercicio
        </button>
      </div>
    </section>
  )
}
