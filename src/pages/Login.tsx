import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router'
import { normalizeError, type NormalizedError } from '../api/errors'
import { destination } from '../auth/destination'
import type { LoginState } from '../auth/RequireAuth'
import { loginSchema } from '../auth/schemas'
import { useAuth } from '../auth/useAuth'
import { DemoNotice } from '../components/DemoNotice'
import { Field } from '../components/Field'
import { PasswordField } from '../components/PasswordField'
import { ErrorNotice } from '../components/states'

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const { state } = useLocation()
  const [failure, setFailure] = useState<NormalizedError>()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  if (isAuthenticated) return <Navigate to={destination(state)} replace />

  const submit = handleSubmit(async (values) => {
    setFailure(undefined)
    try {
      await login(values)
    } catch (error) {
      const normalized = normalizeError(error)
      setFailure(normalized)
      for (const field of ['email', 'password'] as const) {
        if (normalized.fields[field]) setError(field, { message: normalized.fields[field] })
      }
    }
  })

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap auth">
        <div>
          <h1 className="page__title">Entra en tu cuenta</h1>
          <p>Para reservar y ver tus citas.</p>
          <DemoNotice />
        </div>
        <form className="panel-card form-stack" onSubmit={submit} noValidate>
          {(state as LoginState | null)?.expired && (
            <p className="notice" role="status">
              Tu sesión ha caducado. Entra de nuevo y seguirás donde estabas.
            </p>
          )}
          <Field label="Correo" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <PasswordField label="Contraseña" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
          {failure && <ErrorNotice error={failure} />}
          <button type="submit" className="btn btn--primary btn--block" disabled={isSubmitting}>
            {isSubmitting ? 'Entrando…' : 'Entrar'}
          </button>
          <p>
            ¿Primera vez?{' '}
            <Link className="text-link" to="/registro" state={state}>
              Crea tu cuenta
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
