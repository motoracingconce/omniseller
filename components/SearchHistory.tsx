'use client'
import { ChevronRight, History, Loader2 } from 'lucide-react'
import TikTokIcon from '@/components/TikTokIcon'
import { COUNTRIES } from '@/lib/countries'
import type { HistoryEntry } from '@/lib/history'

interface Props {
  entries: HistoryEntry[]
  openingId: string | null
  disabled: boolean
  onOpen: (entry: HistoryEntry) => void
}

function describe(entry: HistoryEntry): string {
  const place = entry.platform === 'tiktok'
    ? 'TikTok'
    : `MercadoLibre ${COUNTRIES.find(c => c.code === entry.country)?.name ?? entry.country}`
  const date = new Date(entry.searched_at).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })
  return `${place} · ${entry.result_count} resultados · ${date}`
}

export default function SearchHistory({ entries, openingId, disabled, onOpen }: Props) {
  return (
    <section className="mb-8">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-2">
        <History className="w-4 h-4" /> Mis búsquedas
      </h2>
      <p className="text-xs text-slate-400 mb-4">Vuelve a abrir tus resultados sin gastar búsquedas de tu plan.</p>

      {entries.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-xl px-4 py-6 text-center text-sm text-slate-400">
          Todavía no tienes búsquedas. Cuando hagas la primera, va a quedar guardada aquí.
        </div>
      ) : (
        <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {entries.map(entry => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onOpen(entry)}
                disabled={disabled}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <span className="w-5 flex-shrink-0 text-center">
                  {entry.platform === 'tiktok' ? <TikTokIcon className="w-4 h-4" /> : '🛒'}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-slate-700 truncate">{entry.query}</span>
                  <span className="block text-xs text-slate-400">{describe(entry)}</span>
                </span>
                {openingId === entry.id
                  ? <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                  : <ChevronRight className="w-4 h-4 text-slate-300" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
