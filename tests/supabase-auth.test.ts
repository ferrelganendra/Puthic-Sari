import { assertEquals } from 'jsr:@std/assert@1'
import { getUser } from '../supabase/functions/_shared/supabase.ts'

Deno.test('getUser verifies the bearer token from the request', async () => {
  const originalFetch = globalThis.fetch
  const originalUrl = Deno.env.get('SUPABASE_URL')
  const originalAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  let authorization = ''

  Deno.env.set('SUPABASE_URL', 'https://example.supabase.co')
  Deno.env.set('SUPABASE_ANON_KEY', 'test-anon-key')
  globalThis.fetch = async (_input, init) => {
    authorization = new Headers(init?.headers).get('authorization') || ''
    return new Response(
      JSON.stringify({ id: 'user-1', email: 'admin@example.com' }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    )
  }

  try {
    const user = await getUser(
      new Request('https://example.com', {
        headers: { authorization: 'Bearer test-access-token' },
      }),
    )
    assertEquals(authorization, 'Bearer test-access-token')
    assertEquals(user?.id, 'user-1')
  } finally {
    globalThis.fetch = originalFetch
    if (originalUrl === undefined) Deno.env.delete('SUPABASE_URL')
    else Deno.env.set('SUPABASE_URL', originalUrl)
    if (originalAnonKey === undefined) Deno.env.delete('SUPABASE_ANON_KEY')
    else Deno.env.set('SUPABASE_ANON_KEY', originalAnonKey)
  }
})
