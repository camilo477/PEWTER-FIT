import { Check, ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { VideoActions } from './video/VideoActions'

interface ExerciseRowProps {
  id: string
  name: string
  details: string
  checked: boolean
  onToggle: () => void
  disclosure?: {
    expanded: boolean
    onToggle: () => void
  }
}

export function ExerciseRow({ id, name, details, checked, onToggle, disclosure }: ExerciseRowProps) {
  const inputId = useId()
  const text = (
    <span className="flex flex-col gap-1">
      <span className="exercise-name text-base/5 font-medium tracking-[-0.015em]">{name}</span>
      <span className="text-sm/5 text-muted">{details}</span>
    </span>
  )

  return (
    <div className="exercise -mx-4 flex" data-checked={checked}>
      {disclosure ? (
        <button
          type="button"
          aria-expanded={disclosure.expanded}
          onClick={disclosure.onToggle}
          className="flex flex-1 items-center justify-between gap-2 rounded-xl py-3.5 pl-4 text-left"
        >
          {text}
          <ChevronDown
            aria-hidden="true"
            size={18}
            className={`shrink-0 text-muted motion-safe:transition-transform ${disclosure.expanded ? 'rotate-180' : ''}`}
          />
        </button>
      ) : (
        <label htmlFor={inputId} className="flex flex-1 cursor-pointer items-center py-3.5 pl-4">
          {text}
        </label>
      )}
      <VideoActions target={`exercise:${id}`} name={name} />
      <label className="relative flex cursor-pointer items-center py-3.5 pr-4 pl-2">
        <input
          id={inputId}
          type="checkbox"
          className="sr-only"
          aria-label={disclosure ? name : undefined}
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
