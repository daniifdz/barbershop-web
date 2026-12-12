import { focusManager } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from './render'
import { server, url } from './server'

// Tuesday 8 December 2026, 08:00 in Madrid.
const NOW = new Date('2026-12-08T07:00:00Z')
const NINE = '2026-12-09T09:00:00Z' // 10:00 in Madrid
const HALF = '2026-12-09T09:30:00Z' // 10:30 in Madrid

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  return () => {
    vi.useRealTimers()
  }
})

const availability = (slots: () => string[], seen: URL[] = []) =>
  http.get(url('/barbers/1/availability'), ({ request }) => {
    seen.push(new URL(request.url))
    return HttpResponse.json({ date: '2026-12-09', service_id: 1, slots: slots() })
  })

async function chooseSlot(user: ReturnType<typeof renderApp>['user'], hour: string) {
  await user.click(await screen.findByRole('radio', { name: /^Corte10/ }))
  await user.click(screen.getByRole('button', { name: 'miércoles, 9 de diciembre' }))
  await user.click(await screen.findByRole('button', { name: hour }))
}

describe('booking', () => {
  it('books a slot and sends starts_at exactly as the API gave it', async () => {
    const seen: URL[] = []
    let sent: unknown
    let authorization: string | null = null
    server.use(
      availability(() => [NINE, HALF], seen),
      http.post(url('/appointments'), async ({ request }) => {
        authorization = request.headers.get('Authorization')
        sent = await request.json()
        return HttpResponse.json(
          { id: 5, barber_id: 1, service_id: 1, starts_at: NINE, ends_at: HALF, status: 'confirmed' },
          { status: 201 },
        )
      }),
    )
    const { user } = renderApp('/reservar', { signedIn: true })

    // The only barber comes preselected.
    expect(await screen.findByRole('radio', { name: 'Pedro' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled()

    await chooseSlot(user, '10:00')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    const title = await screen.findByRole('heading', { name: 'Cita reservada' })
    expect(title).toHaveFocus()
    expect(screen.getByText('miércoles, 9 de diciembre, a las 10:00')).toBeInTheDocument()
    expect(sent).toEqual({ service_id: 1, barber_id: 1, starts_at: NINE })
    expect(authorization).toBe('Bearer test-token')
    expect(seen[0].searchParams.get('service_id')).toBe('1')
    expect(seen[0].searchParams.get('date')).toBe('2026-12-09')
  })

  it('on a taken slot (409) explains, refreshes, keeps the choices and drops only the time', async () => {
    let slots = [NINE, HALF]
    const seen: URL[] = []
    server.use(
      availability(() => slots, seen),
      http.post(url('/appointments'), () => {
        slots = [HALF]
        return HttpResponse.json({ detail: 'slot not available' }, { status: 409 })
      }),
    )
    const { user } = renderApp('/reservar', { signedIn: true })

    await chooseSlot(user, '10:00')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese hueco se acaba de ocupar')
    const list = screen.getByRole('group', { name: 'Huecos disponibles' })
    expect(list).toHaveFocus()
    await waitFor(() => expect(within(list).queryByRole('button', { name: '10:00' })).not.toBeInTheDocument())
    expect(seen).toHaveLength(2)

    expect(within(list).getByRole('button', { name: '10:30' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: /^Corte10/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Pedro' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'miércoles, 9 de diciembre' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('location')).toHaveTextContent('/reservar?servicio=1&dia=2026-12-09')
    expect(screen.getByTestId('location')).not.toHaveTextContent('hueco')
  })

  it('shows a neutral message for a day without slots', async () => {
    server.use(availability(() => []))
    renderApp('/reservar?servicio=1&dia=2026-12-12', { signedIn: true })
    expect(await screen.findByText('No hay huecos este día, prueba otro.')).toBeInTheDocument()
  })

  it('limits the calendar to today and three months ahead', async () => {
    const { user } = renderApp('/reservar', { signedIn: true })
    expect(await screen.findByRole('button', { name: 'lunes, 7 de diciembre' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()
    const next = screen.getByRole('button', { name: 'Mes siguiente' })
    await user.click(next)
    await user.click(next)
    await user.click(next)
    expect(next).toBeDisabled()
    expect(screen.getByRole('button', { name: 'lunes, 8 de marzo' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'martes, 9 de marzo' })).toBeDisabled()
  })

  it('moves through the calendar with the keyboard', async () => {
    const { user } = renderApp('/reservar', { signedIn: true })
    const today = await screen.findByRole('button', { name: 'martes, 8 de diciembre' })
    today.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'miércoles, 9 de diciembre' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: 'miércoles, 16 de diciembre' })).toHaveFocus()
  })
})

describe('booking rejected by the API', () => {
  it.each([
    [400, { detail: 'something unexpected' }, 'No hemos podido reservar esa cita. Elige otra hora u otro día.'],
    [422, { detail: [{ type: 'value_error', loc: ['body', 'starts_at'], msg: 'bad' }] }, 'No hemos podido reservar esa cita.'],
    [422, { detail: 'cannot book in the past' }, 'Esa hora ya ha pasado. Elige otra.'],
    [404, { detail: 'barber not found' }, 'Ese servicio o barbero ya no está disponible.'],
    [429, { detail: 'rate limited' }, 'Has hecho demasiados intentos seguidos.'],
  ])('explains a %i without blaming the server', async (status, body, message) => {
    server.use(
      availability(() => [NINE]),
      http.post(url('/appointments'), () => HttpResponse.json(body, { status })),
    )
    const { user } = renderApp('/reservar', { signedIn: true })
    await chooseSlot(user, '10:00')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(message)
    expect(alert).not.toHaveTextContent(/por nuestra parte|campos marcados/)
  })
})

describe('chosen time that stops being available', () => {
  const comeBackToTheTab = () =>
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
  afterEach(() => focusManager.setFocused(undefined))

  it('warns, clears it from the URL and focuses the list', async () => {
    let slots = [NINE, HALF]
    server.use(availability(() => slots))
    const { user } = renderApp('/reservar', { signedIn: true })
    await chooseSlot(user, '10:00')
    expect(screen.getByTestId('location')).toHaveTextContent('hueco')

    slots = [HALF]
    comeBackToTheTab()

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese hueco se acaba de ocupar')
    const list = screen.getByRole('group', { name: 'Huecos disponibles' })
    await waitFor(() => expect(list).toHaveFocus())
    expect(screen.getByTestId('location')).not.toHaveTextContent('hueco')
    expect(screen.getByTestId('location')).toHaveTextContent('servicio=1&dia=2026-12-09')
    expect(screen.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled()
  })

  it('also warns for a link that arrives with a time already gone', async () => {
    server.use(availability(() => [HALF]))
    renderApp(`/reservar?servicio=1&dia=2026-12-09&hueco=${encodeURIComponent(NINE)}`, { signedIn: true })

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese hueco se acaba de ocupar')
    await waitFor(() => expect(screen.getByTestId('location')).not.toHaveTextContent('hueco'))
  })

  it('does not warn about the time you have just booked yourself', async () => {
    let slots = [NINE, HALF]
    server.use(
      availability(() => slots),
      http.post(url('/appointments'), () => {
        slots = [HALF]
        return HttpResponse.json(
          { id: 5, barber_id: 1, service_id: 1, starts_at: NINE, ends_at: HALF, status: 'confirmed' },
          { status: 201 },
        )
      }),
    )
    const { user } = renderApp('/reservar', { signedIn: true })
    await chooseSlot(user, '10:00')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))
    await screen.findByRole('heading', { name: 'Cita reservada' })
    await user.click(screen.getByRole('button', { name: 'Reservar otra cita' }))

    expect(await screen.findByRole('heading', { name: 'Reserva tu cita' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
