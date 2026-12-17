import { NextRequest, NextResponse } from 'next/server'
import { runSearchAndWait } from '@/lib/apify'
import { getCachedSearch, setCachedSearch } from '@/lib/cache'
import { requireSearchQuota, countSearch } from '@/lib/search-quota'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { query, country = 'CL', maxItems = 50, platform = 'mercadolibre' } = body

    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      return NextResponse.json({ error: 'Debes ingresar una búsqueda válida' }, { status: 400 })
    }

    const q = query.trim()

    const quota = await requireSearchQuota(req)
    if (quota instanceof NextResponse) return quota

    try {
      const cached = await getCachedSearch(q, country, platform)
      if (cached) {
        return NextResponse.json({
          items: cached,
          total: cached.length,
          query: q,
          country,
          fromCache: true,
          searches_used: quota.searchesUsed,
          searches_limit: quota.searchesLimit,
        })
      }
    } catch { /* fallthrough */ }

    const items = await runSearchAndWait({ query: q, country, maxItems })

    if (items.length > 0) {
      setCachedSearch(q, country, items, platform).catch(() => {})
    }

    countSearch(quota)

    return NextResponse.json({
      items,
      total: items.length,
      query: q,
      country,
      fromCache: false,
      searches_used: quota.searchesUsed + 1,
      searches_limit: quota.searchesLimit,
    })
  } catch (err) {
    console.error('Search error:', err)
    return NextResponse.json(
      { error: 'Error al buscar. Intenta de nuevo en unos segundos.' },
      { status: 500 }
    )
  }
}
