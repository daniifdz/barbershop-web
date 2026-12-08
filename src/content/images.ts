/**
 * Every image on the landing page lives here.
 * Add `src` (for example "/fotos/hero.webp", with the file in public/fotos/) to show a real photo;
 * without it the page draws a placeholder. `description` is the alt text in both cases, so update
 * it to say what the real photo shows.
 */
export type Ratio = 'apaisada' | 'vertical' | 'cuadrada'

export interface ShopImage {
  id: string
  description: string
  ratio: Ratio
  /** Tone of the placeholder while there is no photo. */
  tone: 'cuarzo' | 'obsidiana'
  src?: string
}

type Images = Record<
  'hero' | 'visit' | 'servicesHands' | 'servicesTowels' | 'galleryTall' | 'gallerySquare' | 'galleryWide',
  ShopImage
>

export const images: Images = {
  hero: { id: 'hero', description: 'Sillón de barbero', ratio: 'apaisada', tone: 'obsidiana' },
  visit: { id: 'visit', description: 'El local visto desde la puerta', ratio: 'apaisada', tone: 'cuarzo' },
  servicesHands: { id: 'services-hands', description: 'Manos y herramientas', ratio: 'apaisada', tone: 'obsidiana' },
  servicesTowels: { id: 'services-towels', description: 'Toallas y brocha sobre cuarzo', ratio: 'apaisada', tone: 'cuarzo' },
  galleryTall: { id: 'gallery-tall', description: 'Pareja blanco y negro', ratio: 'vertical', tone: 'cuarzo' },
  gallerySquare: { id: 'gallery-square', description: 'Corte a tijera', ratio: 'cuadrada', tone: 'obsidiana' },
  galleryWide: { id: 'gallery-wide', description: 'Detalle del mostrador', ratio: 'apaisada', tone: 'cuarzo' },
}
