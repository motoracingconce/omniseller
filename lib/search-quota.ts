import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { supabaseAdmin } from '@/lib/supabase-admin'

const DEFAULT_LIMIT = 3

export type SearchQuota = {
  userId: string
  searchesUsed: number
  searchesLimit: number
}

export async function requireSearchQuota(req: NextRequest): Promise<SearchQuota | NextResponse> {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) {
    return NextResponse.json({ error: 'registro_requerido' }, { status: 401 })
  }

  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
  const { data } = await client.auth.getUser(token)
  const user = data.user
  if (!user) {
    return NextResponse.json({ error: 'registro_requerido' }, { status: 401 })
  }

  const { data: row } = await supabaseAdmin
    .from('users')
    .select('searches_used, searches_limit')
    .eq('id', user.id)
    .maybeSingle()

  if (!row) {
    await supabaseAdmin.from('users').upsert({
      id: user.id,
      email: user.email!,
      plan: 'trial',
      searches_used: 0,
      searches_limit: DEFAULT_LIMIT,
      trial_ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    }, { onConflict: 'id', ignoreDuplicates: true })
  }

  const searchesUsed = row?.searches_used ?? 0
  const searchesLimit = row?.searches_limit ?? DEFAULT_LIMIT

  if (searchesUsed >= searchesLimit) {
    return NextResponse.json({
      error: 'límite_alcanzado',
      searches_used: searchesUsed,
      searches_limit: searchesLimit,
    }, { status: 403 })
  }

  return { userId: user.id, searchesUsed, searchesLimit }
}

export function countSearch(quota: SearchQuota) {
  void supabaseAdmin
    .from('users')
    .update({ searches_used: quota.searchesUsed + 1 })
    .eq('id', quota.userId)
    .then(() => {}, () => {})
}
