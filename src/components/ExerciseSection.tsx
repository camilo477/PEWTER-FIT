import { Activity, Dumbbell, Footprints, HeartPulse, PersonStanding } from 'lucide-react'
import { checkIds, exerciseDetails } from '../exercises'
import type { ExerciseGroup } from '../types/workout'
import { ExerciseRow } from './ExerciseRow'
import { FlexibilityRoutine } from './FlexibilityRoutine'

const icons = {
  warmup: Activity,
  cardio: HeartPulse,
  strength: Dumbbell,
  stability: Dumbbell,
  return: Footprints,
  flexibility: PersonStanding,
}

interface ExerciseSectionProps {
  group: ExerciseGroup
  completed: ReadonlySet<string>
  onToggle: (ids: string[]) => void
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
        {group.exercises.map((exercise) => (
          <li key={exercise.id}>
            {'rounds' in exercise ? (
              <FlexibilityRoutine
                routine={exercise}
                completed={completed}
                onToggle={onToggle}
              />
            ) : (
              <ExerciseRow
                id={exercise.id}
                name={exercise.name}
                details={exerciseDetails(exercise)}
                checked={completed.has(exercise.id)}
                onToggle={() => onToggle(checkIds(exercise))}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
