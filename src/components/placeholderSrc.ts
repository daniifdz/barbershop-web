import type { ShopImage } from '../content/images'

const TONES = {
  cuarzo: { from: '#f0ede8', to: '#d3cec5', vein: '#fbfaf8', plate: '#e6e2dc', ink: '#45433f' },
  obsidiana: { from: '#303036', to: '#101012', vein: '#37373d', plate: '#1b1b1e', ink: '#d3d0ca' },
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** The same slab as <Placeholder />, as an inline image. Without a viewBox the label keeps its size at any width. */
export function placeholderSrc(description: string, tone: ShopImage['tone']): string {
  const c = TONES[tone]
  const font = 'font-family="Jost, system-ui, sans-serif" text-anchor="middle"'
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">` +
    `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c.from}"/><stop offset="1" stop-color="${c.to}"/></linearGradient>` +
    `<rect width="100%" height="100%" fill="url(#g)"/>` +
    `<svg viewBox="0 0 400 300" preserveAspectRatio="none" fill="none" stroke="${c.vein}" stroke-width="1.5">` +
    `<path vector-effect="non-scaling-stroke" d="M-20 84C100 54 160 156 248 120S360 36 420 60M120-20C168 60 136 102 184 132M-20 246C80 210 220 276 420 198"/></svg>` +
    `<svg x="50%" y="50%" overflow="visible"><rect x="-90" y="-28" width="180" height="56" fill="${c.plate}"/>` +
    `<text ${font} y="-5" font-size="13" font-weight="500" fill="${c.ink}">Insertar foto</text>` +
    `<text ${font} y="16" font-size="14" fill="${c.ink}">${escape(description)}</text></svg></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
