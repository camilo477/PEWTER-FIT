import { useState } from 'react'
import { checkIds, exerciseDetails } from '../exercises'
import type { Exercise, StretchRound } from '../types/workout'
import { ExerciseRow } from './ExerciseRow'

interface FlexibilityRoutineProps {
  routine: Exercise & { rounds: StretchRound[] }
  completed: ReadonlySet<string>
  onToggle: (ids: string[]) => void
}

export function FlexibilityRoutine({ routine, completed, onToggle }: FlexibilityRoutineProps) {
  const [expanded, setExpanded] = useState(false)
  const ids = checkIds(routine)
  const count = ids.filter((id) => completed.has(id)).length
  const checked = count === ids.length
  const partial = count > 0 && !checked ? ` · ${count} de ${ids.length}` : ''

  return (
    <>
      <ExerciseRow
        id={routine.id}
        name={routine.name}
        details={exerciseDetails(routine) + partial}
        checked={checked}
        onToggle={() => onToggle(ids)}
        disclosure={{ expanded, onToggle: () => setExpanded(!expanded) }}
      />
      {expanded && routine.rounds.map((round) => (
        <div key={round.id} className="border-t border-divider pl-2">
          {routine.rounds.length > 1 && (
            <h3 className="pt-3 text-sm font-semibold text-muted">{round.name}</h3>
          )}
          <ul aria-label={round.name} className="divide-y divide-divider">
            {round.stretches.map((stretch) => (
              <li key={stretch.id}>
                <ExerciseRow
                  id={stretch.id}
                  name={stretch.name}
                  details={exerciseDetails(stretch)}
                  checked={completed.has(stretch.id)}
                  onToggle={() => onToggle([stretch.id])}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}
