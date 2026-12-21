import { NextRequest, NextResponse } from 'next/server'
import { getOrCreateProfile, getRequestUser } from '@/lib/search-quota'
import { listHistory, type HistoryEntry } from '@/lib/history'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(req: NextRequest) {
  try {
    const user = await getRequestUser(req)
    if (!user) return NextResponse.json({ error: 'registro_requerido' }, { status: 401 })

    const profile = await getOrCreateProfile(user)
    const history = await listHistory(user.id).catch((err): HistoryEntry[] => {
      console.error('History error:', err)
      return []
    })
    return NextResponse.json({ ...profile, history })
  } catch (err) {
    console.error('Profile error:', err)
    return NextResponse.json({ error: 'No pudimos cargar tu cuenta. Recarga la página.' }, { status: 500 })
  }
}
