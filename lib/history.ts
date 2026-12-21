import { supabaseAdmin } from '@/lib/supabase-admin'

export type HistoryPlatform = 'mercadolibre' | 'tiktok'

export type HistoryEntry = {
  id: string
  query: string
  country: string
  platform: HistoryPlatform
  result_count: number
  searched_at: string
}

type NewEntry = Pick<HistoryEntry, 'query' | 'country' | 'platform' | 'result_count'>

const COLUMNS = 'id, query, country, platform, result_count, searched_at'
const FETCH_LIMIT = 100
const LIST_LIMIT = 20

/** Guarda la búsqueda en el historial del cliente. Si falla, no interrumpe la búsqueda. */
export async function saveHistory(userId: string, entry: NewEntry): Promise<void> {
  const { error } = await supabaseAdmin
    .from('search_history')
    .insert({ user_id: userId, ...entry })
  if (error) console.error('No se pudo guardar el historial:', error.message)
}

/** Últimas búsquedas del cliente, sin repetir la misma consulta. */
export async function listHistory(userId: string): Promise<HistoryEntry[]> {
  const { data, error } = await supabaseAdmin
    .from('search_history')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('searched_at', { ascending: false })
    .limit(FETCH_LIMIT)
  if (error) throw new Error(`No se pudo leer el historial: ${error.message}`)

  const latest = new Map<string, HistoryEntry>()
  for (const row of (data ?? []) as HistoryEntry[]) {
    const key = [row.platform, row.country, row.query.toLowerCase()].join('|')
    if (!latest.has(key)) latest.set(key, row)
  }
  return Array.from(latest.values()).slice(0, LIST_LIMIT)
}

/** Devuelve una búsqueda solo si pertenece al cliente. */
export async function getHistoryEntry(userId: string, id: string): Promise<HistoryEntry | null> {
  const { data, error } = await supabaseAdmin
    .from('search_history')
    .select(COLUMNS)
    .eq('user_id', userId)
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer la búsqueda: ${error.message}`)
  return data as HistoryEntry | null
}
