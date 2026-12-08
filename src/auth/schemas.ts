import { z } from 'zod'

const email = z.string().trim().min(1, 'Escribe tu correo.').pipe(z.email('Escribe un correo válido, como nombre@dominio.es.'))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

// Limits copied from the API's UserCreate schema.
export const registerSchema = z.object({
  full_name: z.string().trim().min(1, 'Escribe tu nombre.').max(100, 'Usa como máximo 100 caracteres.'),
  email,
  phone: z
    .string()
    .trim()
    .min(1, 'Escribe tu teléfono.')
    .max(20, 'Usa como máximo 20 caracteres.')
    .regex(/^\+?[\d\s-]{9,}$/, 'Escribe un teléfono de al menos 9 cifras.'),
  password: z.string().min(8, 'Escribe al menos 8 caracteres.').max(128, 'Usa como máximo 128 caracteres.'),
})
