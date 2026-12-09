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
  hero: { id: 'hero', description: 'Sillón de barbero negro en un local blanco y luminoso', ratio: 'apaisada', tone: 'obsidiana', src: '/fotos/hero.webp' },
  visit: { id: 'visit', description: 'El local visto desde la puerta', ratio: 'apaisada', tone: 'cuarzo', src: '/fotos/visit.webp' },
  servicesHands: { id: 'services-hands', description: 'Manos de barbero con peine y tijeras', ratio: 'apaisada', tone: 'obsidiana', src: '/fotos/services-hands.webp' },
  servicesTowels: { id: 'services-towels', description: 'Toallas y brocha sobre cuarzo', ratio: 'apaisada', tone: 'cuarzo', src: '/fotos/services-towels.webp' },
  galleryTall: { id: 'gallery-tall', description: 'Barbero cortando el pelo a un cliente', ratio: 'vertical', tone: 'cuarzo', src: '/fotos/gallery-tall.webp' },
  gallerySquare: { id: 'gallery-square', description: 'Corte a tijera', ratio: 'cuadrada', tone: 'obsidiana', src: '/fotos/gallery-square.webp' },
  galleryWide: { id: 'gallery-wide', description: 'Detalle del mostrador con navaja y peine', ratio: 'apaisada', tone: 'cuarzo', src: '/fotos/gallery-wide.webp' },
}