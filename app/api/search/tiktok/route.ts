import { NextRequest, NextResponse } from 'next/server'
import { runSearch } from '@/lib/run-search'
import { parseQuery, SEARCH_UNAVAILABLE } from '@/lib/search-input'
import { runTikTokSearchAndWait } from '@/lib/tiktok'

const MAX_ITEMS = 30

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const query = parseQuery(body?.query)
    if (!query) {
      return NextResponse.json({ error: 'Debes ingresar una búsqueda válida' }, { status: 400 })
    }

    return await runSearch(req, {
      query, country: 'GLOBAL', maxItems: MAX_ITEMS, platform: 'tiktok',
      fetchItems: () => runTikTokSearchAndWait({ query, maxItems: MAX_ITEMS }),
    })
  } catch (err) {
    console.error('TikTok search error:', err)
    return NextResponse.json({ error: SEARCH_UNAVAILABLE }, { status: 500 })
  }
}
