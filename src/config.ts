export const SHOP_NAME = import.meta.env.VITE_SHOP_NAME || 'Barbería'

/** Without VITE_API_URL the app talks to the Vite proxy (see vite.config.ts). */
export const API_URL = (import.meta.env.VITE_API_URL || `${window.location.origin}/api`).replace(/\/$/, '')

export const TIME_ZONE = 'Europe/Madrid'

export const BOOKING_MONTHS_AHEAD = 3
