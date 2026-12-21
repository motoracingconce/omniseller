import { NextRequest, NextResponse } from 'next/server'
import { runSearchAndWait } from '@/lib/apify'
import { COUNTRIES } from '@/lib/countries'
import { runSearch } from '@/lib/run-search'
import { parseMaxItems, parseQuery, SEARCH_UNAVAILABLE } from '@/lib/search-input'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const query = parseQuery(body?.query)
    const country = body?.country ?? 'CL'
    const maxItems = parseMaxItems(body?.maxItems)
    if (!query) {
      return NextResponse.json({ error: 'Debes ingresar una búsqueda válida' }, { status: 400 })
    }
    if (!COUNTRIES.some(c => c.code === country)) {
      return NextResponse.json({ error: 'País no disponible' }, { status: 400 })
    }

    return await runSearch(req, {
      query, country, maxItems, platform: 'mercadolibre',
      fetchItems: () => runSearchAndWait({ query, country, maxItems }),
    })
  } catch (err) {
    console.error('Search error:', err)
    return NextResponse.json({ error: SEARCH_UNAVAILABLE }, { status: 500 })
  }
}
