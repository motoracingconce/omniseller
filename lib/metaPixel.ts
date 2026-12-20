// Meta pixel "EmprendedoresDR" (cuenta publicitaria EMPRENDIMIENTOS).
// Override with NEXT_PUBLIC_META_PIXEL_ID; set it to an empty string to disable.
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '1684993529787460'

type Fbq = (...args: unknown[]) => void

function getFbq(): Fbq | null {
  if (typeof window === 'undefined') return null
  const fbq = (window as unknown as { fbq?: Fbq }).fbq
  return typeof fbq === 'function' ? fbq : null
}

export function trackPageView(): void {
  getFbq()?.('track', 'PageView')
}

export function trackEvent(event: string, params?: Record<string, unknown>): void {
  getFbq()?.('track', event, params)
}
