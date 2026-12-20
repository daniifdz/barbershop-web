import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { api, unwrap } from '../api/client'
import { ApiError, normalizeError, type NormalizedError } from '../api/errors'
import { destination } from '../auth/destination'
import { PASSWORD_MAX, PASSWORD_MIN, registerSchema } from '../auth/schemas'
import { useAuth } from '../auth/useAuth'
import { DemoNotice } from '../components/DemoNotice'
import { Field } from '../components/Field'
import { PasswordField } from '../components/PasswordField'
import { ErrorNotice } from '../components/states'

const FIELDS = ['full_name', 'email', 'phone', 'password'] as const
const TAKEN = 'Ya existe una cuenta con ese correo.'

export default function Register() {
  const { isAuthenticated, login } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [failure, setFailure] = useState<NormalizedError>()
  const privacyId = useId()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema), defaultValues: { full_name: '', email: '', phone: '', password: '', privacy: false } })

  if (isAuthenticated) return <Navigate to={destination(state)} replace />

  const submit = handleSubmit(async (values) => {
    setFailure(undefined)
    const { full_name, email, phone, password } = values
    try {
      await unwrap(api.POST('/auth/register', { body: { full_name, email, phone, password } }))
    } catch (error) {
      const normalized =
        error instanceof ApiError && error.status === 409 ? { message: TAKEN, fields: { email: TAKEN } } : normalizeError(error)
      setFailure(normalized)
      const fields: Record<string, string> = normalized.fields
      // Focus the first field the server rejected.
      FIELDS.filter((field) => fields[field]).forEach((field, index) =>
        setError(field, { message: fields[field] }, { shouldFocus: index === 0 }),
      )
      return
    }
    try {
      await login({ email: values.email, password: values.password })
    } catch {
      // The account exists; signing in can be done by hand.
      navigate('/entrar', { state })
    }
  })

  return (
    <main id="contenido" tabIndex={-1} className="page">
      <div className="wrap auth">
        <div>
          <h1 className="page__title">Crea tu cuenta</h1>
          <p>La necesitas para reservar, ver tus citas y cancelarlas.</p>
          <DemoNotice />
        </div>
        <form className="panel-card form-stack" onSubmit={submit} noValidate>
          <Field label="Nombre y apellidos" autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
          <Field label="Correo" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Field label="Teléfono" type="tel" autoComplete="tel" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
          <PasswordField label="Contraseña" autoComplete="new-password" hint={`Entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`} error={errors.password?.message} {...register('password')} />
          <div className="field">
            <div className="check">
              <input
                id={privacyId}
                type="checkbox"
                aria-invalid={errors.privacy ? true : undefined}
                aria-describedby={errors.privacy ? `${privacyId}-error` : undefined}
                {...register('privacy')}
              />
              <label htmlFor={privacyId}>
                He leído el{' '}
                <Link className="text-link" to="/privacidad" target="_blank" rel="noreferrer">
                  aviso de privacidad
                </Link>
              </label>
            </div>
            {errors.privacy && (
              <p className="field__error" id={`${privacyId}-error`}>
                {errors.privacy.message}
              </p>
            )}
          </div>
          {failure && <ErrorNotice error={failure} />}
          <button type="submit" className="btn btn--primary btn--block" disabled={isSubmitting}>
            {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
          <p>
            ¿Ya tienes cuenta?{' '}
            <Link className="text-link" to="/entrar" state={state}>
              Entra aquí
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}
