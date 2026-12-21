import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/** Sesión actual. Si el servidor no responde lanza un error, para no confundirlo con "sin sesión". */
export async function getActiveSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error && isAuthRetryableFetchError(error)) {
    throw new Error('No pudimos conectar con el servidor. Intenta de nuevo en unos minutos.')
  }
  return data.session
}
