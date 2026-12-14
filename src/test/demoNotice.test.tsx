import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './render'

const NOTICE = 'Proyecto de demostración: usa datos de prueba, no introduzcas datos personales reales.'

describe('demo notice', () => {
  it.each([
    ['/registro', 'Crea tu cuenta'],
    ['/entrar', 'Entra en tu cuenta'],
  ])('is shown on %s', async (path, heading) => {
    renderApp(path)
    await screen.findByRole('heading', { level: 1, name: heading })
    expect(screen.getByRole('note')).toHaveTextContent(NOTICE)
  })

  it.each([
    ['/', 'Barbería en León', false],
    ['/reservar', 'Reserva tu cita', true],
    ['/mis-citas', 'Mis citas', true],
    ['/no-existe', 'Esta página no existe', false],
  ])('is a line in the footer of %s', async (path, heading, signedIn) => {
    renderApp(path, { signedIn })
    await screen.findByRole('heading', { level: 1, name: heading })
    expect(within(screen.getByRole('contentinfo')).getByRole('note')).toHaveTextContent(NOTICE)
  })
})
