import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { shop } from '../content/shop'
import { renderApp } from './render'

const FAKE = 'contacto@example.com'

async function landingVisit() {
  renderApp('/')
  return (await screen.findByRole('heading', { name: 'Visita la barbería' })).closest('section')!
}

async function privacyMain() {
  renderApp('/privacidad')
  await screen.findByRole('heading', { level: 1, name: 'Aviso de privacidad' })
  return screen.getByRole('main')
}

function mailtoLinks() {
  return [...document.querySelectorAll('a[href^="mailto:"]')]
}

describe('contact email', () => {
  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('is an empty string when VITE_SHOP_EMAIL is %s', (_, value) => {
    vi.stubEnv('VITE_SHOP_EMAIL', value)
    expect(shop.email).toBe('')
  })

  it('is read from VITE_SHOP_EMAIL', () => {
    vi.stubEnv('VITE_SHOP_EMAIL', FAKE)
    expect(shop.email).toBe(FAKE)
  })

  describe('without VITE_SHOP_EMAIL', () => {
    it('the landing page shows no mail link', async () => {
      vi.stubEnv('VITE_SHOP_EMAIL', undefined)
      const visit = await landingVisit()
      expect(mailtoLinks()).toEqual([])
      expect(within(visit).queryByRole('link', { name: 'Escríbenos' })).not.toBeInTheDocument()
      expect(visit).toHaveTextContent('Ver la zona')
      expect(document.body).not.toHaveTextContent(/undefined|null|mailto/)
    })

    it('the privacy notice shows no mail link nor contact wording', async () => {
      vi.stubEnv('VITE_SHOP_EMAIL', undefined)
      const main = await privacyMain()
      expect(mailtoLinks()).toEqual([])
      expect(main).not.toHaveTextContent('Contacto:')
      expect(main).not.toHaveTextContent('correo de contacto')
      expect(document.body).not.toHaveTextContent(/undefined|null|mailto/)
    })
  })

  describe('with VITE_SHOP_EMAIL', () => {
    it('the landing page links to it', async () => {
      vi.stubEnv('VITE_SHOP_EMAIL', FAKE)
      const visit = await landingVisit()
      expect(within(visit).getByRole('link', { name: 'Escríbenos' })).toHaveAttribute('href', `mailto:${FAKE}`)
    })

    it('the privacy notice shows it', async () => {
      vi.stubEnv('VITE_SHOP_EMAIL', FAKE)
      const main = await privacyMain()
      expect(main).toHaveTextContent(`Barbería. Contacto: ${FAKE}.`)
      expect(main).toHaveTextContent(`escribirnos al correo de contacto (${FAKE})`)
      for (const link of within(main).getAllByRole('link', { name: FAKE })) {
        expect(link).toHaveAttribute('href', `mailto:${FAKE}`)
      }
      expect(document.body).not.toHaveTextContent(/undefined|null/)
    })
  })
})
