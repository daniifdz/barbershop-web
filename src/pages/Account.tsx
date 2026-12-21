import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { api, unwrap } from '../api/client'
import { ApiError, normalizeError, type NormalizedError } from '../api/errors'
import { deleteAccountSchema } from '../auth/schemas'
import { session } from '../auth/session'
import { useAuth } from '../auth/useAuth'
import { ChangePassword } from '../components/ChangePassword'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PasswordField } from '../components/PasswordField'
import { ErrorNotice } from '../components/states'

const CONSEQUENCES = 'Se borrarán tus datos personales y se cancelarán tus citas futuras. No se puede deshacer.'
const WRONG_PASSWORD = 'Contraseña incorrecta.'
const STAFF = 'Las cuentas de barbero y administrador no se pueden borrar desde aquí.'

function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const formId = useId()
  const queryClient = useQueryClient()
  const [failure, setFailure] = useState<NormalizedError>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(deleteAccountSchema), defaultValues: { password: '' } })

  const submit = handleSubmit(async ({ password }) => {
    setFailure(undefined)
    try {
      await unwrap(api.POST('/auth/me/delete', { body: { password } }))
    } catch (error) {
      // A wrong password is not an ended session: it stays open. A 401 is handled by the client like anywhere else.
      if (error instanceof ApiError && error.status === 403) {
        setError('password', { message: WRONG_PASSWORD }, { shouldFocus: true })
      } else if (error instanceof ApiError && error.status === 409) {
        setFailure({ message: STAFF, fields: {} })
      } else {
        setFailure(normalizeError(error))
      }
      return
    }
    // RequireAuth then takes the user home with the notice.
    session.end('deleted')
    queryClient.clear()
  })

  return (
    <ConfirmDialog
      title="¿Borrar tu cuenta?"
      confirmLabel={isSubmitting ? 'Borrando…' : 'Borrar mi cuenta'}
      cancelLabel="Cancelar"
      busy={isSubmitting}
      form={formId}
      onClose={onClose}
    >
      <form id={formId} className="form-stack" onSubmit={submit} noValidate>
        <p>{CONSEQUENCES}</p>
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {failure && <ErrorNotice error={failure} />}
      </form>
    </ConfirmDialog>
  )
}

export default function Account() {
  const { user } = useAuth()
  const [deleting, setDeleting] = useState(false)

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap narrow">
        <h1 className="page__title">Mi cuenta</h1>
        {user && <p>Has entrado como {user.email}.</p>}
        <ChangePassword />
        <section className="stack account-section" aria-labelledby="delete-h">
          <h2 id="delete-h">Borrar mi cuenta</h2>
          <p>{CONSEQUENCES}</p>
          <button type="button" className="btn btn--secondary" onClick={() => setDeleting(true)}>
            Borrar mi cuenta
          </button>
        </section>
        {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
      </div>
    </main>
  )
}
