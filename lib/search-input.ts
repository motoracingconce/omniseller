const MIN_QUERY = 2
const MAX_QUERY = 100
const ITEM_SIZES = [20, 50, 100]
const DEFAULT_ITEMS = 50

export const SEARCH_UNAVAILABLE =
  'La búsqueda no está disponible en este momento. No se descontó de tu plan; intenta más tarde.'

export function parseQuery(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const query = value.trim()
  return query.length >= MIN_QUERY && query.length <= MAX_QUERY ? query : null
}

export function parseMaxItems(value: unknown): number {
  return ITEM_SIZES.includes(Number(value)) ? Number(value) : DEFAULT_ITEMS
}

/** Una copia que se cortó justo en un tamaño menor al pedido está incompleta. */
export function isTruncated(savedCount: number, requested: number): boolean {
  return savedCount < requested && ITEM_SIZES.includes(savedCount)
}
