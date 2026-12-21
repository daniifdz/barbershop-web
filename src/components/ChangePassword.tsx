import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { api, unwrap } from '../api/client'
import { ApiError, normalizeError, type NormalizedError } from '../api/errors'
import { changePasswordSchema, PASSWORD_MAX, PASSWORD_MIN } from '../auth/schemas'
import { PasswordField } from './PasswordField'
import { ErrorNotice } from './states'

const FIELDS = ['current_password', 'new_password'] as const
const WRONG_PASSWORD = 'Contraseña incorrecta.'

export function ChangePassword() {
  const [failure, setFailure] = useState<NormalizedError>()
  const [changed, setChanged] = useState(false)
  const notice = useRef<HTMLParagraphElement>(null)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: '', new_password: '', repeat_password: '' },
  })

  // The submit button loses focus when it is disabled, and a status inserted with its text is often not
  // announced: focusing the notice solves both.
  useEffect(() => {
    if (changed) notice.current?.focus()
  }, [changed])

  const showFailure = (error: unknown) => {
    // A wrong password is not an ended session: it stays open. A 401 is handled by the client like anywhere else.
    if (error instanceof ApiError && error.status === 403) {
      setError('current_password', { message: WRONG_PASSWORD }, { shouldFocus: true })
      return
    }
    const normalized = normalizeError(error)
    const rejected = FIELDS.filter((field) => normalized.fields[field])
    rejected.forEach((field, index) =>
      setError(field, { message: normalized.fields[field] }, { shouldFocus: index === 0 }),
    )
    if (!rejected.length) setFailure(normalized)
  }

  const clearNotices = () => {
    setFailure(undefined)
    setChanged(false)
  }

  const submit = handleSubmit(async ({ current_password, new_password }) => {
    clearNotices()
    try {
      await unwrap(api.POST('/auth/me/password', { body: { current_password, new_password } }))
    } catch (error) {
      showFailure(error)
      return
    }
    reset()
    setChanged(true)
  }, clearNotices)

  return (
    <section className="form-stack account-section" aria-labelledby="password-h">
      <h2 id="password-h">Cambiar contraseña</h2>
      <p>Si te han dado una contraseña temporal, cámbiala aquí.</p>
      <form className="form-stack" onSubmit={submit} noValidate>
        <PasswordField
          label="Contraseña actual"
          toggleSubject="contraseña actual"
          autoComplete="current-password"
          error={errors.current_password?.message}
          {...register('current_password')}
        />
        <PasswordField
          label="Nueva contraseña"
          toggleSubject="contraseña nueva"
          autoComplete="new-password"
          hint={`Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`}
          error={errors.new_password?.message}
          {...register('new_password', { deps: 'repeat_password' })}
        />
        <PasswordField
          label="Repite la nueva contraseña"
          toggleSubject="repetición de la contraseña nueva"
          autoComplete="new-password"
          error={errors.repeat_password?.message}
          {...register('repeat_password')}
        />
        {failure && <ErrorNotice error={failure} />}
        {changed && (
          <p ref={notice} tabIndex={-1} className="notice" role="status">
            Contraseña cambiada.
          </p>
        )}
        <button type="submit" className="btn btn--primary btn--block" disabled={isSubmitting}>
          {isSubmitting ? 'Cambiando…' : 'Cambiar contraseña'}
        </button>
      </form>
    </section>
  )
}
