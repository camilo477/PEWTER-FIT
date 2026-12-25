import { Check, Dumbbell, Footprints, HeartPulse, PersonStanding } from 'lucide-react'
import type { ExerciseGroup } from '../types/workout'

const icons = {
  cardio: HeartPulse,
  strength: Dumbbell,
  return: Footprints,
  flexibility: PersonStanding,
}

interface ExerciseSectionProps {
  group: ExerciseGroup
  completed: ReadonlySet<string>
  onToggle: (id: string) => void
}

export function ExerciseSection({ group, completed, onToggle }: ExerciseSectionProps) {
  const Icon = icons[group.id]

  return (
    <section aria-labelledby={group.id}>
      <h2
        id={group.id}
        className="mb-2.5 flex items-center gap-2 text-lg/6 font-semibold tracking-tight"
      >
        <Icon size={20} aria-hidden="true" className="text-accent" />
        {group.name}
      </h2>
      <ul className="divide-y divide-divider rounded-2xl bg-surface px-4">
        {group.exercises.map(({ id, name, details }) => (
          <li key={id}>
            <label className="exercise relative -mx-4 flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5">
              <input
                type="checkbox"
                className="sr-only"
                checked={completed.has(id)}
                onChange={() => onToggle(id)}
              />
              <span className="flex flex-col gap-1">
                <span className="exercise-name text-base/5 font-medium tracking-[-0.015em]">
                  {name}
                </span>
                <span className="text-sm/5 text-muted">{details}</span>
              </span>
              <span className="check-circle grid size-6 shrink-0 place-items-center rounded-full border-2">
                <Check size={16} strokeWidth={3} aria-hidden="true" />
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}
