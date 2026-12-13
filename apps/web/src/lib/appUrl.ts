/**
 * The URL employees should receive in a WhatsApp message — deliberately not
 * just the current origin: the owner often shares while looking at the app on
 * localhost or a LAN IP, and those links are dead for everybody else.
 *
 * Order: the VITE_PUBLIC_URL build-time value (set once you have a real
 * URL), then whatever the owner typed in the share dialog last time, then
 * this browser's origin as a last resort.
 */
const STORE_KEY = 'nuvolau_share_url'
const configured = (import.meta.env.VITE_PUBLIC_URL ?? '').trim().replace(/\/+$/, '')

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function appPublicUrl(): string {
  if (configured) return configured
  const saved = localStorage.getItem(STORE_KEY)
  if (saved) return stripTrailingSlash(saved)
  return window.location.origin
}

export function rememberAppPublicUrl(url: string): void {
  const clean = stripTrailingSlash(url)
  if (clean) localStorage.setItem(STORE_KEY, clean)
}

const PRIVATE_HOST =
  /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i

/**
 * True when someone on another device could plausibly open this URL.
 * False for localhost, loopback and private LAN addresses (the dev server).
 */
export function isShareableUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url)
    if (PRIVATE_HOST.test(hostname)) return false
    return !/\.local$/i.test(hostname)
  } catch {
    return false
  }
}
