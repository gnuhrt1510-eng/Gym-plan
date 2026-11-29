import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

/**
 * Đồng bộ cho bản web (GitHub Pages) qua Supabase.
 * Cấu hình bằng biến build VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (khoá "anon" công khai theo thiết kế;
 * quyền truy cập do Row Level Security quyết định — xem docs/supabase-setup.sql).
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = !!(URL && KEY)

let client: SupabaseClient | null = null
export function sb(): SupabaseClient | null {
  if (!supabaseConfigured) return null
  if (!client) client = createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  return client
}

export async function currentSession(): Promise<Session | null> {
  const c = sb()
  if (!c) return null
  const { data } = await c.auth.getSession()
  return data.session
}

/** Email này có trong danh sách được phép (bảng members) không */
export async function isMember(): Promise<boolean> {
  const c = sb()
  if (!c) return false
  const { data, error } = await c.from('members').select('email').limit(1)
  return !error && (data?.length ?? 0) > 0
}

export async function sendCode(email: string): Promise<string | null> {
  const c = sb()
  if (!c) return 'Sync is not configured.'
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } })
  return error ? error.message : null
}

export async function verifyCode(email: string, token: string): Promise<string | null> {
  const c = sb()
  if (!c) return 'Sync is not configured.'
  const { error } = await c.auth.verifyOtp({ email, token: token.trim(), type: 'email' })
  return error ? error.message : null
}

export async function signOut() {
  await sb()?.auth.signOut()
  location.reload()
}

export function useAuth(): { session: Session | null; ready: boolean } {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabaseConfigured)
  useEffect(() => {
    const c = sb()
    if (!c) return
    c.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = c.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, ready }
}

/* ---------- bộ chuyển đổi: bảng `docs` giống giao diện collection mà cloud.ts dùng ---------- */

type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { hasPendingWrites: boolean } }

const snap = (id: string, body: Record<string, unknown> | null): Snap => ({
  id,
  exists: body !== null,
  data: () => body ?? undefined,
  metadata: { hasPendingWrites: false },
})

export function supabaseCollection(c: SupabaseClient) {
  return {
    doc(id: string) {
      return {
        async set(body: Record<string, unknown>) {
          const { error } = await c.from('docs').upsert({ id, body, updated_at: new Date().toISOString() })
          if (error) throw error
        },
        async delete() {
          const { error } = await c.from('docs').delete().eq('id', id)
          if (error) throw error
        },
        onSnapshot(next: (s: Snap) => void, err?: (e: unknown) => void) {
          let alive = true
          const load = async () => {
            const { data, error } = await c.from('docs').select('body').eq('id', id).maybeSingle()
            if (!alive) return
            if (error) err?.(error)
            else next(snap(id, (data?.body as Record<string, unknown>) ?? null))
          }
          void load()
          // máy khác lưu → realtime báo ngay; quay lại app → tải lại phòng khi lỡ mất tin
          const ch = c
            .channel(`doc-${id}-${Math.random().toString(36).slice(2, 7)}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: `id=eq.${id}` }, () => void load())
            .subscribe()
          const onVis = () => document.visibilityState === 'visible' && void load()
          document.addEventListener('visibilitychange', onVis)
          return () => {
            alive = false
            document.removeEventListener('visibilitychange', onVis)
            void c.removeChannel(ch)
          }
        },
      }
    },
    limit(n: number) {
      return {
        async get() {
          const { data, error } = await c.from('docs').select('id, body').limit(n)
          if (error) throw error
          return { docs: (data ?? []).map((r) => snap(r.id as string, r.body as Record<string, unknown>)) }
        },
      }
    },
  }
}
