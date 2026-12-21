const NETWORK_ERRORS = ['load failed', 'failed to fetch', 'networkerror', 'network request failed']

export function authErrorMessage(message: string): string {
  const m = message.toLowerCase()
  if (NETWORK_ERRORS.some(e => m.includes(e))) {
    return 'No pudimos conectar con el servidor. Intenta de nuevo en unos minutos.'
  }
  // supabase-js returns the literal message "{}" for any 5xx response from the auth server.
  if (m.trim() === '{}' || m.trim() === '') {
    return 'Tuvimos un problema en el servidor y no se pudo completar. No es tu contraseña. Intenta más tarde.'
  }
  if (m.includes('invalid login credentials')) return 'Email o contraseña incorrectos'
  if (m.includes('already registered')) return 'Ese email ya tiene cuenta. Inicia sesión.'
  if (m.includes('password should be')) return 'La contraseña debe tener al menos 9 caracteres'
  if (m.includes('email not confirmed')) return 'Confirma tu email antes de entrar (revisa tu bandeja y spam)'
  if (m.includes('rate limit') || m.includes('for security purposes')) return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  if (m.includes('invalid') && m.includes('email')) return 'Ese email no es válido'
  console.error('Auth error:', message)
  return 'No se pudo completar. Intenta de nuevo en unos minutos.'
}
