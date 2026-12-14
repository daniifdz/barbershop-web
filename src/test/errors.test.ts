import { describe, expect, it } from 'vitest'
import { ApiError, normalizeError } from '../api/errors'

const apiError = (status: number, detail?: unknown, requestId: string | null = null) => new ApiError(status, detail, requestId)

describe('normalizeError', () => {
  it('maps a 422 array to field messages', () => {
    // Shape taken from the real API.
    const result = normalizeError(
      apiError(422, [
        { type: 'value_error', loc: ['body', 'email'], msg: 'value is not a valid email address' },
        { type: 'string_too_short', loc: ['body', 'password'], msg: 'String should…', ctx: { min_length: 8 } },
        { type: 'string_too_short', loc: ['body', 'full_name'], msg: 'String should…', ctx: { min_length: 1 } },
        { type: 'missing', loc: ['body', 'phone'], msg: 'Field required' },
      ]),
    )
    expect(result.message).toBe('Revisa los campos marcados.')
    expect(result.fields).toEqual({
      email: 'Escribe un correo válido, como nombre@dominio.es.',
      password: 'Escribe al menos 8 caracteres.',
      full_name: 'Este campo es obligatorio.',
      phone: 'Este campo es obligatorio.',
    })
  })

  it('maps a rejected phone to a phone message that never repeats the value', () => {
    const phone = (item: object) =>
      normalizeError(apiError(422, [{ loc: ['body', 'phone'], input: '+34 612 345 678', ...item }])).fields.phone
    expect(phone({ type: 'value_error', msg: 'invalid phone number' })).toBe('Introduce un teléfono válido.')
    expect(phone({ type: 'value_error', msg: 'Value error, invalid phone number' })).toBe('Introduce un teléfono válido.')
    expect(phone({ type: 'string_too_long', msg: 'String should have at most 20 characters', ctx: { max_length: 20 } })).toBe(
      'Usa como máximo 20 caracteres.',
    )
  })

  it('handles a 422 array with no field', () => {
    expect(normalizeError(apiError(422, [{ type: 'json_invalid', loc: ['body'], msg: 'x' }]))).toEqual({
      message: 'Revisa los datos e inténtalo de nuevo.',
      fields: {},
    })
  })

  it('handles a 422 string, translated when known and neutral when not', () => {
    expect(normalizeError(apiError(422, 'email already registered'))).toEqual({
      message: 'Ya existe una cuenta con ese correo.',
      fields: { email: 'Ya existe una cuenta con ese correo.' },
    })
    expect(normalizeError(apiError(422, 'something odd')).message).toBe('Revisa los datos e inténtalo de nuevo.')
  })

  it('hides server details and keeps the request id', () => {
    const result = normalizeError(apiError(500, 'Traceback…', 'abc123'))
    expect(result.message).not.toContain('Traceback')
    expect(result.requestId).toBe('abc123')
  })

  it('has a message for no connection and for unknown values', () => {
    expect(normalizeError(apiError(0)).message).toMatch(/conectar/)
    expect(normalizeError(new Error('x')).fields).toEqual({})
  })
})

describe('normalizeError on 4xx', () => {
  it.each([400, 401, 403, 404, 405, 409, 413, 422, 429])('never blames the server for a %i', (status) => {
    expect(normalizeError(apiError(status, 'whatever')).message).not.toContain('por nuestra parte')
  })
})

describe('normalizeError on 429', () => {
  const GENERIC_WAIT = 'Demasiados intentos, espera un minuto e inténtalo de nuevo.'
  const limited = (retryAfter: string | null) =>
    normalizeError(new ApiError(429, 'too many requests', null, { retryAfter })).message

  it.each([
    ['1', 'Demasiados intentos, espera 1 segundo e inténtalo de nuevo.'],
    ['30', 'Demasiados intentos, espera unos 30 segundos e inténtalo de nuevo.'],
    ['60', 'Demasiados intentos, espera unos 60 segundos e inténtalo de nuevo.'],
    ['61', 'Demasiados intentos, espera unos 2 minutos e inténtalo de nuevo.'],
    ['900', 'Demasiados intentos, espera unos 15 minutos e inténtalo de nuevo.'],
    ['3541', 'Demasiados intentos, espera una hora e inténtalo de nuevo.'],
    ['999999999999999999999', 'Demasiados intentos, espera una hora e inténtalo de nuevo.'],
  ])('says how long to wait for Retry-After %s', (retryAfter, message) => {
    expect(limited(retryAfter)).toBe(message)
  })

  it.each([null, '', 'abc', '30s', '1.5', '-5', '0', '1e3', 'Wed, 21 Oct 2026 07:28:00 GMT'])(
    'asks to wait a minute for Retry-After %j',
    (retryAfter) => {
      expect(limited(retryAfter)).toBe(GENERIC_WAIT)
    },
  )

  it('marks no field', () => {
    expect(normalizeError(apiError(429, 'too many requests')).fields).toEqual({})
  })
})
