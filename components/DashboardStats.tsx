import { BarChart3, Star, TrendingUp } from 'lucide-react'
import { isTrialPlan, planName, trialDaysLeft, type AccountData } from '@/lib/profile'

export default function DashboardStats({ account }: { account: AccountData }) {
  const { plan, searches_used: used, searches_limit: limit } = account
  const isTrial = isTrialPlan(plan)
  const days = trialDaysLeft(account.trial_ends_at)

  const cards = [
    {
      icon: <BarChart3 className="w-5 h-5 text-brand-600" />, bg: 'bg-brand-50',
      title: 'Búsquedas realizadas',
      value: limit < 0 ? String(used) : `${used} / ${limit}`,
      note: limit < 0 ? 'Búsquedas ilimitadas en tu plan' : 'en tu plan actual',
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-green-600" />, bg: 'bg-green-50',
      title: 'Plataformas activas', value: '🛒 + 🎵', note: 'MercadoLibre y TikTok',
    },
    {
      icon: <Star className="w-5 h-5 text-amber-600" />, bg: 'bg-amber-50',
      title: isTrial ? 'Días de prueba' : 'Tu plan',
      value: isTrial ? `${days} ${days === 1 ? 'día' : 'días'}` : planName(plan),
      note: !isTrial ? 'Plan activo' : days > 0 ? 'Prueba gratis activa' : 'Tu prueba terminó. Mejora tu plan.',
    },
  ]

  return (
    <div className="grid sm:grid-cols-3 gap-4">
      {cards.map(card => (
        <div key={card.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 ${card.bg} rounded-xl flex items-center justify-center`}>{card.icon}</div>
            <span className="font-semibold text-slate-700 text-sm">{card.title}</span>
          </div>
          <p className="text-3xl font-extrabold text-slate-900">{card.value}</p>
          <p className="text-slate-400 text-xs mt-1">{card.note}</p>
        </div>
      ))}
    </div>
  )
}
