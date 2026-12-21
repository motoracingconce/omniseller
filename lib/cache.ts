/**
 * Arquitectura de caché para OmniSeller
 *
 * En vez de llamar a Apify cada vez que un usuario busca,
 * corremos scrapers programados 1-2 veces al día y guardamos
 * los resultados en Supabase por {query + country + date}.
 *
 * Flujo:
 * 1. Usuario busca "mini proyector" en Chile
 * 2. Buscamos en caché (Supabase): ¿hay datos de hoy para esa query+país?
 *    - SÍ → devolvemos los datos cacheados (0 créditos Apify)
 *    - NO → llamamos Apify, guardamos en caché, devolvemos resultados
 *
 * Esto reduce el consumo de Apify en ~90% porque:
 * - Las búsquedas más populares ya estarán cacheadas
 * - Muchos usuarios buscan lo mismo (productos virales del momento)
 * - El scraper programado corre 1-2x/día para las categorías top
 */

import { supabaseAdmin } from './supabase-admin'

type Platform = 'mercadolibre' | 'tiktok'

export type SavedSearch<T> = { items: T[]; scraped_at: string }

const CACHE_TTL_HOURS = 12 // datos frescos por 12 horas

const normalize = (query: string) => query.toLowerCase().trim()

/** Última copia guardada, aunque ya haya vencido como caché. La usa el historial. */
export async function getSavedSearch<T>(
  query: string,
  country: string,
  platform: Platform
): Promise<SavedSearch<T> | null> {
  const { data, error } = await supabaseAdmin
    .from('search_cache')
    .select('items, scraped_at')
    .eq('query', normalize(query))
    .eq('country', country)
    .eq('platform', platform)
    .order('scraped_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(`No se pudo leer la búsqueda guardada: ${error.message}`)
  return data as SavedSearch<T> | null
}

export async function getCachedSearch<T>(
  query: string,
  country: string,
  platform: Platform
): Promise<T[] | null> {
  const saved = await getSavedSearch<T>(query, country, platform)
  if (!saved) return null
  const ageMs = Date.now() - new Date(saved.scraped_at).getTime()
  return ageMs < CACHE_TTL_HOURS * 60 * 60 * 1000 ? saved.items : null
}

export async function setCachedSearch<T>(
  query: string,
  country: string,
  items: T[],
  platform: Platform
): Promise<void> {
  const now = new Date()
  const { error } = await supabaseAdmin.from('search_cache').upsert({
    query: normalize(query),
    country,
    platform,
    items,
    result_count: items.length,
    scraped_at: now.toISOString(),
    expires_at: new Date(now.getTime() + CACHE_TTL_HOURS * 60 * 60 * 1000).toISOString(),
  }, { onConflict: 'query,country,platform' })
  if (error) console.error('No se pudo guardar la caché:', error.message)
}

// SQL para crear la tabla en Supabase:
// CREATE TABLE search_cache (
//   id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
//   query TEXT NOT NULL,
//   country TEXT NOT NULL,
//   platform TEXT NOT NULL DEFAULT 'mercadolibre',
//   items JSONB NOT NULL DEFAULT '[]',
//   result_count INT DEFAULT 0,
//   scraped_at TIMESTAMPTZ DEFAULT NOW(),
//   expires_at TIMESTAMPTZ NOT NULL,
//   UNIQUE(query, country, platform)
// );
// CREATE INDEX idx_cache_lookup ON search_cache(query, country, platform, expires_at);
