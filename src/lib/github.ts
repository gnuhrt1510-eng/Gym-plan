/**
 * Đồng bộ dữ liệu lên GitHub (bản web): mỗi "chunk" là một file JSON trong thư mục `gym-data/`
 * của nhánh riêng `gym-data` (không kích hoạt deploy web). Mã truy cập (fine-grained token, quyền
 * Contents: Read & write cho đúng repo này) chỉ lưu trong trình duyệt của máy đó.
 */

const KEY = 'gymplan:github'
const API = 'https://api.github.com'
const DIR = 'gym-data'

export interface GhConfig {
  token: string
  /** "owner/repo" */
  repo: string
  branch: string
}

export const DEFAULT_REPO = 'gnuhrt1510-eng/Gym-plan'
export const DATA_BRANCH = 'gym-data'

export function getGhConfig(): GhConfig | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as GhConfig) : null
  } catch {
    return null
  }
}

export function setGhConfig(cfg: GhConfig | null) {
  try {
    if (cfg) localStorage.setItem(KEY, JSON.stringify(cfg))
    else localStorage.removeItem(KEY)
  } catch {
    /* bỏ qua */
  }
}

async function api(cfg: GhConfig, path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  })
}

/* base64 <-> UTF-8 (JSON có tiếng Việt) */
export function encodeB64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
export function decodeB64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

/** Kiểm tra mã + quyền ghi, tạo nhánh dữ liệu nếu chưa có. Trả về thông báo lỗi hoặc null. */
export async function connectGithub(cfg: GhConfig): Promise<string | null> {
  // Ký tự lạ (dấu cách giữa chuỗi, chữ có dấu do bộ gõ, xuống dòng…) làm fetch ném lỗi trước khi gửi đi.
  if (!/^[\x21-\x7e]+$/.test(cfg.token)) return 'The token has invalid characters (spaces, accents or line breaks). Copy it again from GitHub and paste it as-is.'
  try {
    const repoRes = await api(cfg, `/repos/${cfg.repo}`)
    if (repoRes.status === 401) return 'The token is invalid or expired.'
    if (repoRes.status === 404) return `Can’t see ${cfg.repo} with this token. Give it access to this repository.`
    if (!repoRes.ok) return `GitHub error ${repoRes.status}.`
    const repo = (await repoRes.json()) as { default_branch: string; permissions?: { push?: boolean } }
    if (repo.permissions && !repo.permissions.push) return 'The token can read but not write. Set Contents to “Read and write”.'
    const branchRes = await api(cfg, `/repos/${cfg.repo}/git/ref/heads/${cfg.branch}`)
    if (branchRes.status === 404) {
      const base = await api(cfg, `/repos/${cfg.repo}/git/ref/heads/${repo.default_branch}`)
      if (!base.ok) return 'Couldn’t read the repository’s default branch.'
      const sha = ((await base.json()) as { object: { sha: string } }).object.sha
      const created = await api(cfg, `/repos/${cfg.repo}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${cfg.branch}`, sha }) })
      if (!created.ok) return `Couldn’t create the “${cfg.branch}” branch (error ${created.status}). Check the token has Contents: Read and write.`
    } else if (!branchRes.ok) return `GitHub error ${branchRes.status}.`
    return null
  } catch (e) {
    const detail = e instanceof Error && e.message ? ` (${e.message})` : ''
    return `Couldn’t reach api.github.com. Check your connection, VPN or ad blocker.${detail}`
  }
}

type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { hasPendingWrites: boolean } }
const snap = (id: string, body: Record<string, unknown> | null): Snap => ({ id, exists: body !== null, data: () => body ?? undefined, metadata: { hasPendingWrites: false } })

/** Bộ chuyển đổi: thư mục gym-data/ trên GitHub ↔ giao diện collection mà cloud.ts dùng */
export function githubCollection(cfg: GhConfig) {
  const shas = new Map<string, string>()
  const path = (id: string) => `${DIR}/${id}.json`
  const ref = `?ref=${encodeURIComponent(cfg.branch)}`

  const readFile = async (id: string): Promise<Record<string, unknown> | null> => {
    const res = await api(cfg, `/repos/${cfg.repo}/contents/${path(id)}${ref}`)
    if (res.status === 404) {
      shas.delete(id)
      return null
    }
    if (!res.ok) throw new Error(`GitHub ${res.status}`)
    const f = (await res.json()) as { sha: string; content: string }
    shas.set(id, f.sha)
    return JSON.parse(decodeB64(f.content)) as Record<string, unknown>
  }

  const put = async (id: string, body: Record<string, unknown>, retry = true): Promise<void> => {
    const sha = shas.get(id)
    const res = await api(cfg, `/repos/${cfg.repo}/contents/${path(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ message: `data: ${id}`, content: encodeB64(JSON.stringify(body, null, 1)), branch: cfg.branch, ...(sha ? { sha } : {}) }),
    })
    if ((res.status === 409 || res.status === 422) && retry) {
      // sha cũ (máy khác vừa ghi) → lấy sha mới rồi ghi lại
      await readFile(id).catch(() => null)
      return put(id, body, false)
    }
    if (!res.ok) throw new Error(`GitHub ${res.status}`)
    const out = (await res.json()) as { content?: { sha: string } }
    if (out.content?.sha) shas.set(id, out.content.sha)
  }

  return {
    doc(id: string) {
      return {
        set: (body: Record<string, unknown>) => put(id, body),
        async delete() {
          if (!shas.has(id)) await readFile(id).catch(() => null)
          const sha = shas.get(id)
          if (!sha) return
          const res = await api(cfg, `/repos/${cfg.repo}/contents/${path(id)}`, {
            method: 'DELETE',
            body: JSON.stringify({ message: `data: delete ${id}`, sha, branch: cfg.branch }),
          })
          if (!res.ok && res.status !== 404) throw new Error(`GitHub ${res.status}`)
          shas.delete(id)
        },
        onSnapshot(next: (s: Snap) => void, err?: (e: unknown) => void) {
          let alive = true
          const load = () =>
            readFile(id)
              .then((b) => alive && next(snap(id, b)))
              .catch((e) => alive && err?.(e))
          void load()
          // không có realtime: tải lại khi quay lại app và mỗi 60 giây
          const onVis = () => document.visibilityState === 'visible' && void load()
          document.addEventListener('visibilitychange', onVis)
          const t = setInterval(() => document.visibilityState === 'visible' && void load(), 60000)
          return () => {
            alive = false
            clearInterval(t)
            document.removeEventListener('visibilitychange', onVis)
          }
        },
      }
    },
    limit(n: number) {
      return {
        async get() {
          const res = await api(cfg, `/repos/${cfg.repo}/contents/${DIR}${ref}`)
          if (res.status === 404) return { docs: [] as Snap[] }
          if (!res.ok) throw new Error(`GitHub ${res.status}`)
          const files = ((await res.json()) as { name: string; sha: string }[]).filter((f) => f.name.endsWith('.json')).slice(0, n)
          const docs = await Promise.all(
            files.map(async (f) => {
              const id = f.name.slice(0, -5)
              return snap(id, await readFile(id))
            }),
          )
          return { docs }
        },
      }
    },
  }
}
