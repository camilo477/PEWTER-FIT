import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { trackDialog } from '../hooks/useAndroidBack'

interface DialogProps {
  title: string
  subtitle?: string
  busy?: boolean
  player?: boolean
  hideCloseButton?: boolean
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, subtitle, busy, player, hideCloseButton, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const untrack = trackDialog(dialog)
    return () => {
      untrack()
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="app-dialog"
      data-player={player}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose()
      }}
    >
      <div className="space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 wrap-anywhere">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {!hideCloseButton && (
            <button
              type="button"
              aria-label="Cerrar"
              disabled={busy}
              className="icon-button -mt-2 -mr-2 text-muted"
              onClick={onClose}
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </header>
        {children}
      </div>
    </dialog>
  )
}
