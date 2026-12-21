import { NextRequest, NextResponse } from 'next/server'
import { getRequestUser } from '@/lib/search-quota'
import { getHistoryEntry } from '@/lib/history'
import { getSavedSearch } from '@/lib/cache'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!UUID.test(params.id)) {
      return NextResponse.json({ error: 'Búsqueda no válida' }, { status: 400 })
    }
    const user = await getRequestUser(req)
    if (!user) return NextResponse.json({ error: 'registro_requerido' }, { status: 401 })

    const entry = await getHistoryEntry(user.id, params.id)
    const saved = entry && await getSavedSearch(entry.query, entry.country, entry.platform)
    if (!entry || !saved) {
      return NextResponse.json({ error: 'Esos resultados ya no están guardados. Vuelve a buscar.' }, { status: 404 })
    }
    return NextResponse.json({ ...entry, items: saved.items, scraped_at: saved.scraped_at })
  } catch (err) {
    console.error('History detail error:', err)
    return NextResponse.json({ error: 'No pudimos abrir esa búsqueda. Intenta de nuevo.' }, { status: 500 })
  }
}
