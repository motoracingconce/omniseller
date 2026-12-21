import { NextRequest, NextResponse } from 'next/server'
import { getCachedSearch, setCachedSearch } from '@/lib/cache'
import { saveHistory, type HistoryPlatform } from '@/lib/history'
import { isTruncated } from '@/lib/search-input'
import { refundSearch, requireSearchAccess, reserveSearch } from '@/lib/search-quota'

type SearchJob<T> = {
  query: string
  country: string
  platform: HistoryPlatform
  maxItems: number
  fetchItems: () => Promise<T[]>
}

/** Caché, descuento de la cuota, búsqueda e historial: igual para todas las plataformas. */
export async function runSearch<T>(req: NextRequest, job: SearchJob<T>): Promise<NextResponse> {
  const access = await requireSearchAccess(req)
  if (access instanceof NextResponse) return access
  const { user } = access

  const cached = await getCachedSearch<T>(job.query, job.country, job.platform).catch(() => null)
  const usable = cached && !isTruncated(cached.length, job.maxItems) ? cached.slice(0, job.maxItems) : null

  let items: T[]
  let profile = access.profile
  if (usable) {
    items = usable
  } else {
    const reserved = await reserveSearch(user)
    if (reserved instanceof NextResponse) return reserved
    try {
      items = await job.fetchItems()
    } catch (err) {
      await refundSearch(user)
      throw err
    }
    profile = reserved
    if (items.length > 0) await setCachedSearch(job.query, job.country, items, job.platform)
  }

  if (items.length > 0) {
    await saveHistory(user.id, {
      query: job.query, country: job.country, platform: job.platform, result_count: items.length,
    })
  }

  return NextResponse.json({
    items,
    total: items.length,
    query: job.query,
    country: job.country,
    platform: job.platform,
    fromCache: usable !== null,
    searches_used: profile.searches_used,
    searches_limit: profile.searches_limit,
  })
}
