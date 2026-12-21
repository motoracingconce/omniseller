'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

/** Quien ya tiene la sesión abierta va a su panel, o a su cuenta si venía a contratar un plan. */
export function useRedirectIfSignedIn() {
  const router = useRouter()
  useEffect(() => {
    supabase.auth.getSession().then(
      ({ data }) => { 
        if (!data.session) return
        const plan = new URLSearchParams(window.location.search).get('plan')
        router.replace(plan ? `/account?plan=${encodeURIComponent(plan)}` : '/dashboard')
      },
      () => { /* sin sesión legible: se queda en el formulario */ },
    )
  }, [router])
}
