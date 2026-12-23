import { z } from 'zod'
import { SAME_PASSWORD } from '../api/errors'

const email = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo.')
  .pipe(z.email('Escribe un correo válido, como nombre@dominio.es.'))

// Spanish number: 9 digits starting with 6, 7, 8 or 9; spaces and a +34 prefix are allowed.
const SPANISH_PHONE = /^(?:\+34)?[6-9]\d{8}$/

// Sent without any whitespace: the API rejects doubled spaces, tabs and non-breaking spaces.
const phone = z
  .string()
  .trim()
  .min(1, 'Escribe tu teléfono.')
  .max(20, 'Usa como máximo 20 caracteres.')
  .transform((value) => value.replace(/\s/g, ''))
  .refine((value) => SPANISH_PHONE.test(value), {
    message: 'Escribe un teléfono español de 9 cifras que empiece por 6, 7, 8 o 9, como 612 345 678.',
  })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

// Limits copied from the API's UserCreate schema (OpenAPI minLength/maxLength).
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Escribe al menos ${PASSWORD_MIN} caracteres.`)
  .max(PASSWORD_MAX, `Usa como máximo ${PASSWORD_MAX} caracteres.`)

export const registerSchema = z.object({
  full_name: z.string().trim().min(1, 'Escribe tu nombre.').max(100, 'Usa como máximo 100 caracteres.'),
  email,
  phone,
  password: newPassword,
  // Only for the form: the API's UserCreate rejects extra fields, so it is never sent.
  privacy: z.boolean().refine((value) => value, 'Marca la casilla para confirmar que has leído el aviso de privacidad.'),
})

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Escribe tu contraseña actual.'),
    new_password: newPassword,
    // Only for the form: it is never sent.
    repeat_password: z.string(),
  })
  .refine((values) => values.new_password !== values.current_password, { path: ['new_password'], message: SAME_PASSWORD })
  .refine((values) => values.repeat_password === values.new_password, {
    path: ['repeat_password'],
    message: 'Las contraseñas no coinciden.',
  })
