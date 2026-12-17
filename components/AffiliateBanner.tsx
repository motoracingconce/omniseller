import TikTokIcon from '@/components/TikTokIcon'

export default function AffiliateBanner() {
  return (
    <div className="bg-gradient-to-r from-black via-[#1a1a2e] to-black text-white px-4 py-2.5">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-x-3 gap-y-1 text-center text-sm">
        <span className="inline-flex items-center gap-1.5 bg-[#EE1D52] text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
          <TikTokIcon className="w-3 h-3" /> PRONTO
        </span>
        <span className="font-semibold">Mercado de afiliados</span>
        <span className="text-slate-300">Encuentra el producto perfecto para vender o para promocionar.</span>
      </div>
    </div>
  )
}
