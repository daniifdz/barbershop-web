const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

/** The API sends prices as decimal strings; Intl formats them exactly, with no float in between. */
export function formatPrice(price: string): string {
  return /^-?\d+(\.\d+)?$/.test(price) ? euros.format(price as `${number}`) : price
}
