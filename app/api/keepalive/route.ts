import { createClient } from '@supabase/supabase-js'

export const runtime = 'edge'

export async function GET(request: Request) {
  // Vercel cron only sends the Authorization header when CRON_SECRET is set.
  // Without it, every cron call was rejected and Supabase paused for inactivity.
  // The query below is harmless, so only enforce the secret when it exists.
  const secret = process.env.CRON_SECRET
  const auth = request.headers.get('authorization')
  if (secret && auth !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await supabase.from('users').select('id').limit(1)
  return Response.json({ ok: !error, ts: Date.now() })
}
