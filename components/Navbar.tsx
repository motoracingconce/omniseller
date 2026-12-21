'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import AffiliateBanner from '@/components/AffiliateBanner'
import TikTokIcon from '@/components/TikTokIcon'
import { supabase } from '@/lib/supabase'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session), () => {})
  }, [])

  const cta = signedIn
    ? { href: '/dashboard', label: 'Ir a mi panel' }
    : { href: '/auth/register', label: 'Probar gratis' }

  return (
    <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-sm border-b border-slate-100 z-50">
      <AffiliateBanner />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            <span className="text-brand-600">Omni</span><span className="text-slate-800">Seller</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link href="#tiktok" className="inline-flex items-center gap-1.5 text-slate-900 hover:text-[#EE1D52] text-sm font-semibold transition-colors">
              <TikTokIcon className="w-4 h-4" /> TikTok
            </Link>
            <Link href="#features" className="text-slate-600 hover:text-brand-600 text-sm font-medium transition-colors">
              Qué incluye
            </Link>
            <Link href="#pricing" className="text-slate-600 hover:text-brand-600 text-sm font-medium transition-colors">
              Precios
            </Link>
            {!signedIn && (
              <Link href="/auth/login" className="text-slate-600 hover:text-brand-600 text-sm font-medium transition-colors">
                Iniciar sesión
              </Link>
            )}
            <Link href={cta.href} className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors">
              {cta.label}
            </Link>
          </div>

          <button className="md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden py-4 border-t border-slate-100 flex flex-col gap-4">
            <Link href="#tiktok" className="text-slate-900 font-semibold text-sm" onClick={() => setOpen(false)}>TikTok</Link>
            <Link href="#features" className="text-slate-600 text-sm" onClick={() => setOpen(false)}>Qué incluye</Link>
            <Link href="#pricing" className="text-slate-600 text-sm" onClick={() => setOpen(false)}>Precios</Link>
            {!signedIn && (
              <Link href="/auth/login" className="text-slate-600 text-sm" onClick={() => setOpen(false)}>Iniciar sesión</Link>
            )}
            <Link href={cta.href} className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-semibold text-center" onClick={() => setOpen(false)}>
              {cta.label}
            </Link>
          </div>
        )}
      </div>
    </nav>
  )
}
