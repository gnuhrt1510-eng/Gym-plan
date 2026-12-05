import { afterEach, describe, expect, it, vi } from 'vitest'
import { decodeB64, encodeB64, githubCollection } from './github'

/** GitHub giả: thư mục gym-data/ trong bộ nhớ, sha đổi mỗi lần ghi */
function fakeGithub() {
  const files = new Map<string, { sha: string; content: string }>()
  let n = 0
  const json = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), { status })
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const u = new URL(url)
    const m = u.pathname.match(/\/contents\/(.+)$/)!
    const p = decodeURIComponent(m[1])
    const method = init?.method ?? 'GET'
    if (method === 'GET') {
      if (p === 'gym-data') return json(200, [...files.keys()].map((k) => ({ name: k.split('/')[1], sha: files.get(k)!.sha })))
      const f = files.get(p)
      return f ? json(200, f) : json(404, { message: 'Not Found' })
    }
    const body = JSON.parse(String(init!.body))
    const cur = files.get(p)
    if (method === 'PUT') {
      if (cur && body.sha !== cur.sha) return json(409, { message: 'sha mismatch' })
      const sha = `s${++n}`
      files.set(p, { sha, content: body.content })
      return json(200, { content: { sha } })
    }
    if (method === 'DELETE') {
      files.delete(p)
      return json(200, {})
    }
    return json(400, {})
  })
  vi.stubGlobal('fetch', fetchMock)
  return { files }
}

afterEach(() => vi.unstubAllGlobals())

describe('GitHub sync', () => {
  it('mã hoá base64 giữ đúng tiếng Việt', () => {
    expect(decodeB64(encodeB64('Phở bò 🍜 ăn sáng'))).toBe('Phở bò 🍜 ăn sáng')
  })

  it('ghi, đọc danh sách, ghi đè khi máy khác vừa ghi, xoá', async () => {
    const { files } = fakeGithub()
    const cfg = { token: 't', repo: 'me/Gym-plan', branch: 'gym-data' }
    const a = githubCollection(cfg)
    const b = githubCollection(cfg) // "máy" thứ hai, không biết sha của máy A
    await a.doc('app.core').set({ heightCm: 181 })
    await b.doc('app.core').set({ heightCm: 182 }) // 409 → tự lấy sha mới rồi ghi lại
    expect(files.size).toBe(1)
    const list = await a.limit(1000).get()
    expect(list.docs.map((d) => [d.id, d.data()])).toEqual([['app.core', { heightCm: 182 }]])
    await a.doc('app.core').delete()
    expect(files.size).toBe(0)
  })
})
