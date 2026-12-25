import { Check, ChevronDown } from 'lucide-react'
import { useId } from 'react'
import type { DurationOption } from './timers/DurationForm'
import { VideoActions } from './video/VideoActions'

interface ExerciseRowProps {
  id: string
  name: string
  details: string
  progress: string
  duration?: DurationOption
  checked: boolean
  onToggle: () => void
  expanded?: boolean
  onExpand?: () => void
}

export function ExerciseRow({ id, name, details, progress, duration, checked, onToggle, expanded, onExpand }: ExerciseRowProps) {
  const inputId = useId()
  const textClass = 'flex min-w-0 flex-1 cursor-pointer flex-col justify-center gap-1 py-3.5 pl-4 text-left wrap-anywhere'
  const content = (
    <>
      <span className="flex items-center gap-1.5">
        <span className="exercise-name text-base/5 font-medium tracking-[-0.015em]">{name}</span>
        {onExpand && (
          <ChevronDown size={14} aria-hidden="true"
            className={`shrink-0 text-muted motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`} />
        )}
      </span>
      {details && (
        <span className="text-sm/5 text-muted">
          {details}{progress && <> · <span className="whitespace-nowrap">{progress}</span></>}
        </span>
      )}
    </>
  )

  return (
    <div className="exercise -mx-4 flex" data-checked={checked}>
      {onExpand ? (
        <button type="button" className={textClass} aria-expanded={expanded}
          aria-controls={expanded ? `sets-${id}` : undefined} onClick={onExpand}>
          {content}
        </button>
      ) : <label htmlFor={inputId} className={textClass}>{content}</label>}
      <VideoActions target={`exercise:${id}`} name={name} duration={duration} />
      <label className="relative flex cursor-pointer items-center py-3.5 pr-4 pl-2">
        <input
          id={inputId}
          aria-label={`Completar ${name}`}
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
