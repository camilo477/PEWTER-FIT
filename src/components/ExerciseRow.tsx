import { Check } from 'lucide-react'
import { useId } from 'react'
import { VideoActions } from './video/VideoActions'

interface ExerciseRowProps {
  id: string
  name: string
  details: string
  checked: boolean
  onToggle: () => void
}

export function ExerciseRow({ id, name, details, checked, onToggle }: ExerciseRowProps) {
  const inputId = useId()

  return (
    <div className="exercise -mx-4 flex" data-checked={checked}>
      <label htmlFor={inputId} className="flex min-w-0 flex-1 cursor-pointer flex-col justify-center gap-1 py-3.5 pl-4 wrap-anywhere">
        <span className="exercise-name text-base/5 font-medium tracking-[-0.015em]">{name}</span>
        {details && <span className="text-sm/5 text-muted">{details}</span>}
      </label>
      <VideoActions target={`exercise:${id}`} name={name} />
      <label className="relative flex cursor-pointer items-center py-3.5 pr-4 pl-2">
        <input
          id={inputId}
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={onToggle}
        />
        <span className="check-circle grid size-6 shrink-0 place-items-center rounded-full border-2">
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        </span>
      </label>
    </div>
  )
}
