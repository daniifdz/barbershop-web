import { useState, type ComponentProps } from 'react'
import { Field } from './Field'

type Props = Omit<ComponentProps<typeof Field>, 'type' | 'action'> & {
  /** What the toggle shows or hides, for its accessible name: tells several passwords apart on one screen. */
  toggleSubject?: string
}

export function PasswordField({ toggleSubject = 'contraseña', ...props }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      action={(inputId) => (
        <button
          type="button"
          className="field__toggle"
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${toggleSubject}`}
          aria-pressed={visible}
          aria-controls={inputId}
          onClick={() => setVisible((value) => !value)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" focusable="false">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M4 20 20 4" />}
          </svg>
        </button>
      )}
    />
  )
}
