'use client'
import { useState } from 'react'
import { authErrorMessage } from '@/lib/auth-errors'
import { supabase } from '@/lib/supabase'

export default function ResendConfirmation({ email }: { email: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  async function resend() {
    setStatus('sending')
    setError('')
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (resendError) throw resendError
      setStatus('sent')
    } catch (err) {
      setError(authErrorMessage(err instanceof Error ? err.message : ''))
      setStatus('idle')
    }
  }

  if (status === 'sent') {
    return <p className="mt-3 text-xs text-emerald-700">Te enviamos el correo de nuevo. Revisa también spam.</p>
  }
  return (
    <div className="mt-3">
      <button type="button" onClick={resend} disabled={status === 'sending'}
        className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60">
        {status === 'sending' ? 'Enviando...' : '¿No te llegó? Enviar de nuevo'}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
