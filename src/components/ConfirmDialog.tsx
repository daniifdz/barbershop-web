import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel: string
  busy?: boolean
  /** The id of a form inside the dialog: the confirm button then submits it. */
  form?: string
  onConfirm?: () => void
  onClose: () => void
}

/** Native modal dialog: focus stays inside, Escape closes, focus returns to the opener. */
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel, busy, form, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const safe = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement as HTMLElement | null
    // jsdom has no showModal.
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    // The harmless choice gets the focus.
    safe.current?.focus()
    return () => {
      if (dialog.open) dialog.close?.()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      onKeyDown={(event) => {
        // Same as the native cancel, also where the dialog is not modal (jsdom).
        if (event.key !== 'Escape') return
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
      <div className="dialog__actions">
        <button ref={safe} type="button" className="btn btn--secondary" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type={form ? 'submit' : 'button'}
          form={form}
          className="btn btn--primary"
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
