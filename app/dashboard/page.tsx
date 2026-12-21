'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Search, Loader2, ChevronRight, LogOut } from 'lucide-react'
import { COUNTRIES } from '@/lib/countries'
import type { MLProduct } from '@/lib/apify'
import type { TikTokVideo } from '@/lib/tiktok'
import ResultsTable from '@/components/ResultsTable'
import TikTokResults from '@/components/TikTokResults'
import AffiliateBanner from '@/components/AffiliateBanner'
import DashboardStats from '@/components/DashboardStats'
import SearchHistory from '@/components/SearchHistory'
import TikTokIcon from '@/components/TikTokIcon'
import type { HistoryEntry } from '@/lib/history'
import { apiGet, SessionExpiredError, type AccountData } from '@/lib/profile'
import { getActiveSession } from '@/lib/session'
import { supabase } from '@/lib/supabase'

type Platform = 'mercadolibre' | 'tiktok'

const LIMIT_REACHED = '__limite__'

const VIRAL_CATEGORIES: { label: string; emoji: string; query: string }[] = [
  { label: 'Belleza y skincare', emoji: '💄', query: 'skincare coreano' },
  { label: 'Gadgets de cocina', emoji: '🍳', query: 'gadgets de cocina' },
  { label: 'Mascotas', emoji: '🐶', query: 'accesorios para mascotas' },
  { label: 'Fitness en casa', emoji: '💪', query: 'fitness en casa' },
  { label: 'Tecnología y celular', emoji: '📱', query: 'accesorios para celular' },
  { label: 'Hogar y organización', emoji: '🏠', query: 'organizadores para el hogar' },
]

export default function DashboardPage() {
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [platform, setPlatform] = useState<Platform>('tiktok')
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('CL')
  const [maxItems, setMaxItems] = useState(50)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mlResults, setMlResults] = useState<MLProduct[] | null>(null)
  const [ttResults, setTtResults] = useState<TikTokVideo[] | null>(null)
  const [lastQuery, setLastQuery] = useState('')
  const [lastCountry, setLastCountry] = useState('CL')
  const [savedNote, setSavedNote] = useState('')
  const [account, setAccount] = useState<AccountData | null>(null)
  const [accountError, setAccountError] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const linkFailed = window.location.hash.includes('error=')

    const load = async () => {
      try {
        const session = await getActiveSession()
        if (!active) return
        if (!session) {
          router.replace(linkFailed ? '/auth/login?aviso=enlace' : '/auth/login')
          return
        }
        setUserEmail(session.user.email ?? null)
        const loaded = await apiGet<AccountData>('/api/me', session.access_token)
        if (active) setAccount(loaded)
      } catch (err) {
        if (!active) return
        if (err instanceof SessionExpiredError) {
          await supabase.auth.signOut({ scope: 'local' })
          router.replace('/auth/login')
          return
        }
        setAccountError(err instanceof Error ? err.message : 'No pudimos cargar tu cuenta.')
      }
    }

    load()
    return () => { active = false }
  }, [router])

  /** Pide el token al momento de usarlo: supabase-js lo renueva si venció. */
  async function getToken(): Promise<string> {
    const session = await getActiveSession()
    if (!session) throw new SessionExpiredError('Tu sesión venció')
    return session.access_token
  }

  function showError(err: unknown) {
    if (err instanceof SessionExpiredError) {
      router.replace('/auth/login')
      return
    }
    setError(err instanceof Error ? err.message : 'Error al buscar')
  }

  function showResults(p: Platform, items: unknown[], q: string, c: string) {
    setMlResults(p === 'mercadolibre' ? items as MLProduct[] : null)
    setTtResults(p === 'tiktok' ? items as TikTokVideo[] : null)
    setLastQuery(q)
    setLastCountry(c)
  }

  function clearResults() {
    setMlResults(null)
    setTtResults(null)
    setSavedNote('')
    setError('')
  }

  async function openHistory(entry: HistoryEntry) {
    setError('')
    setOpeningId(entry.id)
    try {
      const saved = await apiGet<{ items: unknown[]; scraped_at: string }>(`/api/history/${entry.id}`, await getToken())
      setPlatform(entry.platform)
      setQuery(entry.query)
      if (entry.platform === 'mercadolibre') setCountry(entry.country)
      showResults(entry.platform, saved.items, entry.query, entry.country)
      setSavedNote(`Resultados guardados el ${new Date(saved.scraped_at).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}`)
    } catch (err) {
      showError(err)
    } finally {
      setOpeningId(null)
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  async function handleSearch(e: React.FormEvent | null, overrideQuery?: string) {
    if (e) e.preventDefault()
    const q = (overrideQuery ?? query).trim()
    if (!q || loading) return

    setError('')
    setLoading(true)
    const isMl = platform === 'mercadolibre'

    try {
      const token = await getToken()
      const res = await fetch(isMl ? '/api/search' : '/api/search/tiktok', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(isMl ? { query: q, country, maxItems } : { query: q, maxItems: 30 }),
      })
      if (res.status === 401) throw new SessionExpiredError('Tu sesión venció')

      // Si el servidor corta por tiempo, la respuesta puede no venir en JSON.
      const data = await res.json().catch(() => null)
      const usage = typeof data?.searches_used === 'number'
        ? { searches_used: data.searches_used as number, searches_limit: data.searches_limit as number }
        : null
      if (usage) setAccount(prev => prev && { ...prev, ...usage })
      if (res.status === 403 && data?.error === 'límite_alcanzado') {
        setError(LIMIT_REACHED)
        return
      }
      if (res.status === 403 && data?.error === 'prueba_terminada') {
        setError('Tu prueba gratis terminó. Puedes seguir viendo tus búsquedas guardadas.')
        return
      }
      if (!res.ok || !data) throw new Error(data?.error ?? 'La búsqueda tardó demasiado. Intenta de nuevo.')

      showResults(platform, data.items, q, country)
      setSavedNote(data.fromCache ? 'Resultados de las últimas 12 horas. No se descontó una búsqueda.' : '')
      // El historial es un extra: si no se actualiza, los resultados igual se muestran.
      apiGet<AccountData>('/api/me', token).then(setAccount, () => {})
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const hasResults = mlResults !== null || ttResults !== null

  if (!account) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-4 text-center">
        {accountError ? (
          <>
            <p className="text-sm text-slate-600">{accountError}</p>
            <button onClick={() => window.location.reload()}
              className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-700">
              Reintentar
            </button>
          </>
        ) : (
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" aria-label="Cargando" />
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="font-extrabold text-lg">
            <span className="text-brand-600">Omni</span><span className="text-slate-800">Seller</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs text-slate-400 truncate max-w-[200px]">{userEmail}</span>
            <Link href="/account" className="text-sm text-slate-600 hover:text-brand-600 font-medium transition-colors">
              Mi cuenta
            </Link>
            <button onClick={handleSignOut}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors">
              <LogOut className="w-3.5 h-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      <AffiliateBanner />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Encuentra el próximo producto viral</h1>
          <p className="text-slate-500 text-sm">Conoce lo que más se vende en TikTok y MercadoLibre: precios, competencia y videos que están explotando.</p>
        </div>

        {/* Search card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 shadow-sm">
          {/* Platform toggle */}
          <div className="flex gap-2 mb-5">
            <button
              onClick={() => setPlatform('tiktok')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                platform === 'tiktok'
                  ? 'bg-black text-white border-black shadow-sm'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
              }`}
            >
              <TikTokIcon className="w-4 h-4" /> TikTok
            </button>
            <button
              onClick={() => setPlatform('mercadolibre')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                platform === 'mercadolibre'
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-brand-300'
              }`}
            >
              🛒 MercadoLibre
            </button>
          </div>

          {/* Search form */}
          <form onSubmit={handleSearch} className="w-full">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={platform === 'mercadolibre'
                    ? 'Ej: mini proyector, masajeador de cuello, faja moldeadora...'
                    : 'Ej: tiktok made me buy it, gadgets virales, skincare...'}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    platform === 'tiktok'
                      ? 'border-slate-200 focus:ring-slate-800'
                      : 'border-slate-200 focus:ring-brand-400'
                  }`}
                  disabled={loading}
                />
              </div>

              {platform === 'mercadolibre' && (
                <>
                  <select value={country} onChange={e => setCountry(e.target.value)}
                    className="px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
                    disabled={loading}>
                    {COUNTRIES.map(c => (
                      <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                    ))}
                  </select>
                  <select value={maxItems} onChange={e => setMaxItems(Number(e.target.value))}
                    className="px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 bg-white"
                    disabled={loading}>
                    <option value={20}>20 resultados</option>
                    <option value={50}>50 resultados</option>
                    <option value={100}>100 resultados</option>
                  </select>
                </>
              )}

              <button type="submit" disabled={loading || !query.trim()}
                className={`flex items-center justify-center gap-2 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-w-[120px] ${
                  platform === 'tiktok' ? 'bg-black hover:bg-slate-800' : 'bg-brand-600 hover:bg-brand-700'
                }`}>
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Buscando...</>
                ) : (
                  <><Search className="w-4 h-4" /> Buscar</>
                )}
              </button>
            </div>

            {platform === 'tiktok' && (
              <p className="text-xs text-slate-400 mt-2">
                🎵 TikTok busca videos virales globales. Puede tardar ~1-2 minutos la primera vez.
              </p>
            )}

            {error && error !== LIMIT_REACHED && (
              <div className="mt-3 text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg border border-red-100">
                {error}
              </div>
            )}
            {error === LIMIT_REACHED && (
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-amber-800">Alcanzaste el límite de búsquedas de tu plan</p>
                  <p className="text-xs text-amber-600 mt-0.5">Usaste {account.searches_used} de {account.searches_limit} búsquedas. Puedes seguir viendo tus búsquedas guardadas.</p>
                </div>
                <Link href="/pricing" className="text-sm font-bold bg-amber-500 text-white px-4 py-2 rounded-lg hover:bg-amber-600 transition-colors whitespace-nowrap">
                  Ver planes →
                </Link>
              </div>
            )}
          </form>
        </div>

        {/* Results */}
        {hasResults && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 shadow-sm">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button onClick={clearResults}
                className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand-600 font-medium transition-colors">
                <ArrowLeft className="w-4 h-4" /> Volver al panel
              </button>
              {savedNote && (
                <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                  {savedNote}
                </span>
              )}
            </div>
            {mlResults && mlResults.length > 0 && <ResultsTable items={mlResults} query={lastQuery} country={lastCountry} />}
            {ttResults && ttResults.length > 0 && <TikTokResults items={ttResults} query={lastQuery} />}
            {(mlResults ?? ttResults)?.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">
                No encontramos resultados para “{lastQuery}”. Prueba con otras palabras.
              </p>
            )}
          </div>
        )}

        {/* Quick searches */}
        {!hasResults && (
          <>
            <div className="mb-8">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">🔥 Lo más viral hoy</h2>
              <p className="text-xs text-slate-400 mb-4">
                Las categorías que más se mueven en TikTok y dropshipping. Toca una para buscar en {platform === 'tiktok' ? 'TikTok' : 'MercadoLibre'}.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {VIRAL_CATEGORIES.map(cat => (
                  <button key={cat.label} disabled={loading}
                    onClick={() => {
                      setQuery(cat.query)
                      handleSearch(null, cat.query)
                    }}
                    className={`flex items-center gap-2 bg-white border rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition-all text-left group disabled:opacity-60 ${
                      platform === 'tiktok'
                        ? 'border-slate-200 hover:border-slate-800 hover:text-black'
                        : 'border-slate-200 hover:border-brand-300 hover:text-brand-700'
                    }`}>
                    <span className="text-lg">{cat.emoji}</span>
                    <span className="flex-1 text-xs">{cat.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <SearchHistory
              entries={account.history}
              openingId={openingId}
              disabled={loading || openingId !== null}
              onOpen={openHistory}
            />

            <DashboardStats account={account} />
          </>
        )}
      </main>
    </div>
  )
}
