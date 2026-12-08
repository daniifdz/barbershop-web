import type { Ratio, ShopImage } from '../content/images'

const SIZE: Record<Ratio, [number, number]> = { apaisada: [400, 300], vertical: [400, 500], cuadrada: [400, 400] }

interface Props {
  description: string
  ratio: Ratio
  tone: ShopImage['tone']
  className?: string
}

/** Stand-in for a photo: a quartz or obsidian slab drawn in SVG, no external files. */
export function Placeholder({ description, ratio, tone, className = '' }: Props) {
  const [w, h] = SIZE[ratio]
  return (
    <div className={`ph ph--${tone} ph--${ratio} ${className}`} role="img" aria-label={description}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <path d={`M-20 ${h * 0.28} C ${w * 0.25} ${h * 0.18}, ${w * 0.4} ${h * 0.52}, ${w * 0.62} ${h * 0.4} S ${w * 0.9} ${h * 0.12}, ${w + 20} ${h * 0.2}`} />
        <path d={`M${w * 0.3} -20 C ${w * 0.42} ${h * 0.2}, ${w * 0.34} ${h * 0.34}, ${w * 0.46} ${h * 0.44}`} />
        <path d={`M-20 ${h * 0.82} C ${w * 0.2} ${h * 0.7}, ${w * 0.55} ${h * 0.92}, ${w + 20} ${h * 0.66}`} />
      </svg>
      <span className="ph__text" aria-hidden="true">
        <span className="ph__action">Insertar foto</span>
        <span>{description}</span>
      </span>
    </div>
  )
}
