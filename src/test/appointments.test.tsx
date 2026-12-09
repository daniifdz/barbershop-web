import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { Appointment } from '../api/client'
import { renderApp } from './render'
import { server, url } from './server'

const appointment = (id: number, starts_at: string, status = 'confirmed'): Appointment => ({
  id,
  barber_id: 1,
  service_id: 2,
  starts_at,
  ends_at: starts_at,
  status,
})

function serve(list: Appointment[]) {
  server.use(http.get(url('/appointments/me'), () => HttpResponse.json(list)))
}

describe('my appointments', () => {
  it('joins names and price, and cancels after a confirmation', async () => {
    const list = [appointment(11, '2099-06-15T08:00:00Z')]
    serve(list)
    let cancelled: string | undefined
    server.use(
      http.post(url('/appointments/:id/cancel'), ({ params }) => {
        cancelled = String(params.id)
        list[0] = { ...list[0], status: 'cancelled' }
        return HttpResponse.json(list[0])
      }),
    )
    const { user } = renderApp('/mis-citas', { signedIn: true })

    // 08:00Z in June is 10:00 in Madrid.
    expect(await screen.findByRole('heading', { name: 'lunes, 15 de junio, a las 10:00' })).toBeInTheDocument()
    expect(await screen.findByText(/Corte y barba con Pedro, 13,00\s€/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Cancelar cita del/ }))
    const dialog = screen.getByRole('dialog', { name: '¿Cancelar esta cita?' })
    expect(cancelled).toBeUndefined()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar la cita' }))

    expect(await screen.findByText('Cita cancelada.')).toBeInTheDocument()
    expect(cancelled).toBe('11')
    await waitFor(() => expect(screen.getByRole('button', { name: /Cancelar cita del/ })).toBeDisabled())
    expect(screen.getByText('Ya está cancelada.')).toBeInTheDocument()
  })

  it('keeps the appointment when the dialog is dismissed', async () => {
    serve([appointment(11, '2099-06-15T08:00:00Z')])
    const { user } = renderApp('/mis-citas', { signedIn: true })
    const open = await screen.findByRole('button', { name: /Cancelar cita del/ })
    await user.click(open)
    await user.click(screen.getByRole('button', { name: 'Mantener la cita' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(open).toHaveFocus()
  })

  it('disables and explains what can no longer be cancelled', async () => {
    serve([appointment(1, '2020-01-10T09:00:00Z'), appointment(2, '2099-01-10T09:00:00Z', 'cancelled')])
    renderApp('/mis-citas', { signedIn: true })
    const buttons = await screen.findAllByRole('button', { name: /Cancelar cita del/ })
    buttons.forEach((button) => expect(button).toBeDisabled())
    expect(screen.getByText('Ya ha empezado, no se puede cancelar.')).toBeInTheDocument()
    expect(screen.getByText('Ya está cancelada.')).toBeInTheDocument()
  })

  it('explains a 409 from the server', async () => {
    serve([appointment(11, '2099-06-15T08:00:00Z')])
    server.use(http.post(url('/appointments/11/cancel'), () => HttpResponse.json({ detail: 'already cancelled' }, { status: 409 })))
    const { user } = renderApp('/mis-citas', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: /Cancelar cita del/ }))
    await user.click(screen.getByRole('button', { name: 'Cancelar la cita' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ya estaba cancelada o ya ha empezado')
  })

  it('has an empty state', async () => {
    serve([])
    renderApp('/mis-citas', { signedIn: true })
    expect(await screen.findByText('Todavía no tienes citas.')).toBeInTheDocument()
  })
})

describe('cancellation rejected by the API', () => {
  it.each([
    [409, 'appointment already started', 'No se puede cancelar: la cita ya estaba cancelada o ya ha empezado.'],
    [404, 'appointment not found', 'No encontramos esa cita en tu cuenta.'],
    [400, 'something unexpected', 'No hemos podido cancelar la cita.'],
    [403, 'forbidden', 'No hemos podido cancelar la cita.'],
  ])('explains a %i (%s) without blaming the server', async (status, detail, message) => {
    serve([appointment(11, '2099-06-15T08:00:00Z')])
    server.use(http.post(url('/appointments/11/cancel'), () => HttpResponse.json({ detail }, { status })))
    const { user } = renderApp('/mis-citas', { signedIn: true })
    await user.click(await screen.findByRole('button', { name: /Cancelar cita del/ }))
    await user.click(screen.getByRole('button', { name: 'Cancelar la cita' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(message)
    expect(alert).not.toHaveTextContent('por nuestra parte')
  })
})
