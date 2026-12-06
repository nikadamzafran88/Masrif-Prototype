import { Icon } from '../../ui'
import { toneOf } from './data'

/* Product picture: the seller's photo when there is one, otherwise a coloured tile with the product icon. */
export function ProductArt({product, size = 'card'}) {
  if (product.photo) return <span className="mk-art" data-size={size}><img src={product.photo} alt=""/></span>
  const icon = size === 'big' ? 64 : size === 'thumb' ? 22 : 40
  return <span className="mk-art" data-tone={toneOf(product.id)} data-size={size}><Icon name={product.icon || 'gift'} size={icon}/></span>
}
