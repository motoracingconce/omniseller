import type { Profile } from '@/lib/search-quota'
import type { HistoryEntry } from '@/lib/history'

export type AccountData = Profile & { history: HistoryEntry[] }

const TRIAL_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

export function isTrialPlan(plan: string): boolean {
  return plan === 'trial' || plan === 'free'
}

export function trialDaysLeft(trialEndsAt: string | null): number {
  if (!trialEndsAt) return TRIAL_DAYS
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / DAY_MS))
}

const PLAN_NAMES: Record<string, string> = {
  trial: 'Prueba gratis',
  free: 'Prueba gratis',
  starter: 'Starter',
  pro: 'Pro',
  agency: 'Agency',
}

export function planName(plan: string): string {
  return PLAN_NAMES[plan] ?? plan
}

export class SessionExpiredError extends Error {}

/** Llama a la API con la sesión del cliente y devuelve los datos o un error legible. */
export async function apiGet<T>(path: string, accessToken: string): Promise<T> {
  const res = await fetch(path, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' })
  if (res.status === 401) throw new SessionExpiredError('Tu sesión venció')
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? 'No pudimos cargar la información. Recarga la página.')
  return data as T
}
