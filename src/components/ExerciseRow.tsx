import { Check, ChevronDown } from 'lucide-react'

interface ExerciseRowProps {
  name: string
  details: string
  checked: boolean
  onToggle: () => void
  disclosure?: {
    expanded: boolean
    onToggle: () => void
  }
}

export function ExerciseRow({ name, details, checked, onToggle, disclosure }: ExerciseRowProps) {
  const text = (
    <span className="flex flex-col gap-1">
      <span className="exercise-name text-base/5 font-medium tracking-[-0.015em]">{name}</span>
      <span className="text-sm/5 text-muted">{details}</span>
    </span>
  )

  return (
    <div className="exercise -mx-4 flex" data-checked={checked}>
      {disclosure && (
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
      )}
      <label className={`relative flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 ${disclosure ? '' : 'flex-1'}`}>
        <input
          type="checkbox"
          className="sr-only"
          aria-label={disclosure ? name : undefined}
          checked={checked}
          onChange={onToggle}
        />
        {!disclosure && text}
        <span className="check-circle grid size-6 shrink-0 place-items-center rounded-full border-2">
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        </span>
      </label>
    </div>
  )
}
