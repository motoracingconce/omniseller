import { NextRequest, NextResponse } from 'next/server'
import { createClient, type User } from '@supabase/supabase-js'
import { isTrialPlan } from '@/lib/profile'
import { supabaseAdmin } from '@/lib/supabase-admin'

const DEFAULT_LIMIT = 3
const TRIAL_DAYS = 7
const MAX_ATTEMPTS = 5

export type Profile = {
  plan: string
  searches_used: number
  /** Un valor negativo significa búsquedas ilimitadas. */
  searches_limit: number
  trial_ends_at: string | null
}

export async function getRequestUser(req: NextRequest): Promise<User | null> {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!token) return null

  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { data, error } = await client.auth.getUser(token)
  // Una caída del servidor de Auth no debe confundirse con una sesión inválida.
  if (error && (error.status === undefined || error.status === 0 || error.status === 429 || error.status >= 500)) throw error
  return data.user
}

export async function getOrCreateProfile(user: User): Promise<Profile> {
  const { data: row, error } = await supabaseAdmin
    .from('users')
    .select('plan, searches_used, searches_limit, trial_ends_at')
    .eq('id', user.id)
    .maybeSingle()
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`)

  if (row) {
    return {
      plan: row.plan ?? 'trial',
      searches_used: row.searches_used ?? 0,
      searches_limit: row.searches_limit ?? DEFAULT_LIMIT,
      trial_ends_at: row.trial_ends_at ?? null,
    }
  }

  const profile: Profile = {
    plan: 'trial',
    searches_used: 0,
    searches_limit: DEFAULT_LIMIT,
    trial_ends_at: new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString(),
  }
  const { error: insertError } = await supabaseAdmin
    .from('users')
    .upsert({ id: user.id, email: user.email!, ...profile }, { onConflict: 'id', ignoreDuplicates: true })
  if (insertError) throw new Error(`No se pudo crear el perfil: ${insertError.message}`)
  return profile
}

function limitReached(profile: Profile): NextResponse {
  return NextResponse.json({
    error: 'límite_alcanzado',
    searches_used: profile.searches_used,
    searches_limit: profile.searches_limit,
  }, { status: 403 })
}

function hasReachedLimit(profile: Profile): boolean {
  return profile.searches_limit >= 0 && profile.searches_used >= profile.searches_limit
}

function isTrialOver(profile: Profile): boolean {
  return isTrialPlan(profile.plan)
    && profile.trial_ends_at !== null
    && new Date(profile.trial_ends_at).getTime() <= Date.now()
}

/** Usuario con derecho a buscar, o la respuesta de error que corresponde. */
export async function requireSearchAccess(req: NextRequest): Promise<{ user: User; profile: Profile } | NextResponse> {
  const user = await getRequestUser(req)
  if (!user) return NextResponse.json({ error: 'registro_requerido' }, { status: 401 })

  const profile = await getOrCreateProfile(user)
  if (isTrialOver(profile)) return NextResponse.json({ error: 'prueba_terminada' }, { status: 403 })
  if (hasReachedLimit(profile)) return limitReached(profile)
  return { user, profile }
}

/**
 * Cambia el contador solo si nadie más lo cambió entre la lectura y la escritura.
 * Devuelve false si otra búsqueda se adelantó.
 */
async function compareAndSetUsed(userId: string, current: number, next: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('users')
    .update({ searches_used: next })
    .eq('id', userId)
    .eq('searches_used', current)
    .select('id')
  if (error) throw new Error(`No se pudo actualizar el contador: ${error.message}`)
  return (data ?? []).length > 0
}

/** Descuenta la búsqueda antes de ejecutarla, para que varias a la vez no se salten el límite. */
export async function reserveSearch(user: User): Promise<Profile | NextResponse> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const profile = await getOrCreateProfile(user)
    if (hasReachedLimit(profile)) return limitReached(profile)
    const used = profile.searches_used + 1
    if (await compareAndSetUsed(user.id, profile.searches_used, used)) {
      return { ...profile, searches_used: used }
    }
  }
  throw new Error('No se pudo reservar la búsqueda')
}

/** Devuelve la búsqueda al cliente cuando no se pudo completar. */
export async function refundSearch(user: User): Promise<void> {
  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const { searches_used: used } = await getOrCreateProfile(user)
      if (used <= 0 || await compareAndSetUsed(user.id, used, used - 1)) return
    }
    console.error('No se pudo devolver la búsqueda: demasiados intentos')
  } catch (err) {
    console.error('No se pudo devolver la búsqueda:', err)
  }
}
