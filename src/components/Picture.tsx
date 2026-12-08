import type { ShopImage } from '../content/images'
import { Placeholder } from './Placeholder'
import { placeholderSrc } from './placeholderSrc'

interface Props {
  image: ShopImage
  className?: string
  eager?: boolean
  /** A background behind a whole section: always an <img>, also while it is a placeholder. */
  layer?: boolean
}

/** Shows the real photo when images.ts gives it a `src`, the placeholder otherwise. */
export function Picture({ image, className = '', eager = false, layer = false }: Props) {
  if (!image.src && !layer) {
    return <Placeholder description={image.description} ratio={image.ratio} tone={image.tone} className={className} />
  }
  return (
    <img
      className={`photo photo--${image.ratio} ${className}`}
      src={image.src ?? placeholderSrc(image.description, image.tone)}
      alt={image.description}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
    />
  )
}
