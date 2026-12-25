import { Activity, Dumbbell, Footprints, HeartPulse, PersonStanding } from 'lucide-react'
import { useState } from 'react'
import { checkIds, exerciseDetails } from '../exercises'
import { canTrack } from '../performance'
import type { ExercisePerformance, SetAction, SetExercise } from '../types/performance'
import type { ExerciseGroup } from '../types/workout'
import { ExerciseRow } from './ExerciseRow'
import { SetPanel } from './sets/SetPanel'

const icons = {
  warmup: Activity,
  cardio: HeartPulse,
  strength: Dumbbell,
  stability: Dumbbell,
  return: Footprints,
  flexibility: PersonStanding,
}

interface ExerciseListProps {
  date: string
  groups: ExerciseGroup[]
  records: ExercisePerformance[]
  completed: ReadonlySet<string>
  onToggle: (ids: string[]) => void
  onRecord: (exercise: SetExercise, action: SetAction) => void
}

export function GroupHeading({ group }: { group: ExerciseGroup }) {
  const Icon = icons[group.id]

  return (
    <h2
      id={group.id}
      className="mb-2.5 flex items-center gap-2 text-lg/6 font-semibold tracking-tight"
    >
      <Icon size={20} aria-hidden="true" className="text-accent" />
      {group.name}
    </h2>
  )
}

export function ExerciseList({ date, groups, records, completed, onToggle, onRecord }: ExerciseListProps) {
  const [open, setOpen] = useState<string>()

  return groups.map((group) => (
    <section key={group.id} aria-labelledby={group.id}>
      <GroupHeading group={group} />
      <ul className="divide-y divide-divider rounded-2xl bg-surface px-4">
        {group.exercises.map((exercise) => {
          const ids = checkIds(exercise)
          const checked = ids.every((id) => completed.has(id))
          const trackable = canTrack(exercise)
          const expanded = open === exercise.id
          const record = records.find((item) => item.exerciseId === exercise.id)
          const done = record?.sets.filter((set) => set.completed).length ?? 0
          const progress = record && done && !checked ? `${done} de ${record.sets.length} series` : ''
          return (
            <li key={exercise.id}>
              <ExerciseRow
                id={exercise.id}
                name={exercise.name}
                duration={'minutes' in exercise ? {
                  date, exerciseId: exercise.id, minutes: exercise.minutes, maxMinutes: exercise.maxMinutes,
                } : undefined}
                details={exerciseDetails(exercise, !!progress)}
                progress={progress}
                checked={checked}
                onToggle={() => onToggle(ids)}
                expanded={expanded}
                onExpand={trackable ? () => setOpen(expanded ? undefined : exercise.id) : undefined}
              />
              {trackable && expanded && (
                <SetPanel
                  date={date}
                  exercise={exercise}
                  record={record}
                  onChange={(action) => onRecord(exercise, action)}
                />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  ))
}
