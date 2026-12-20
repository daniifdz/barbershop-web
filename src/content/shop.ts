export const shop = {
  city: 'León',
  mapUrl: 'https://www.openstreetmap.org/way/547292532',
  /** Empty when VITE_SHOP_EMAIL is unset or blank: the site then shows no contact email. */
  get email(): string {
    return import.meta.env.VITE_SHOP_EMAIL?.trim() ?? ''
  },
  hours: [
    { label: 'Lunes a viernes', weekdays: [0, 1, 2, 3, 4], value: '10:00 a 20:00' },
    { label: 'Sábado y domingo', weekdays: [5, 6], value: 'Cerrado' },
  ],
}
