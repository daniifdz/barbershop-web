import type { ShopImage } from '../content/images'
import { Placeholder } from './Placeholder'

/** Shows the real photo when images.ts gives it a `src`, the placeholder otherwise. */
export function Picture({ image, className = '', eager = false }: { image: ShopImage; className?: string; eager?: boolean }) {
  if (!image.src) {
    return <Placeholder description={image.description} ratio={image.ratio} tone={image.tone} className={className} />
  }
  return (
    <img
      className={`photo photo--${image.ratio} ${className}`}
      src={image.src}
      alt={image.description}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
    />
  )
}
