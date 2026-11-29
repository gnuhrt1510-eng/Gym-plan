import { describe, expect, it } from 'vitest'
import { supabaseCollection } from './supabase'

/** Client giả: bảng docs trong bộ nhớ, đủ các hàm mà bộ chuyển đổi dùng */
function fakeClient() {
  const rows = new Map<string, Record<string, unknown>>()
  const q = (filterId?: string) => ({
    eq: (_c: string, v: string) => q(v),
    limit: async (n: number) => ({ data: [...rows.entries()].slice(0, n).map(([id, body]) => ({ id, body })), error: null }),
    maybeSingle: async () => ({ data: filterId && rows.has(filterId) ? { body: rows.get(filterId) } : null, error: null }),
  })
  const client = {
    from: () => ({
      upsert: async (r: { id: string; body: Record<string, unknown> }) => (rows.set(r.id, r.body), { error: null }),
      delete: () => ({ eq: async (_c: string, id: string) => (rows.delete(id), { error: null }) }),
      select: () => q(),
    }),
    channel: () => ({ on: function () { return this }, subscribe: function () { return this } }),
    removeChannel: async () => {},
  }
  return { client, rows }
}

describe('supabase adapter', () => {
  it('ghi, đọc danh sách, xoá', async () => {
    const { client, rows } = fakeClient()
    const coll = supabaseCollection(client as never)
    await coll.doc('app.core').set({ a: 1 })
    await coll.doc('app~meta').set({ updatedAt: 5 })
    expect(rows.size).toBe(2)
    const list = await coll.limit(1000).get()
    expect(list.docs.map((d) => d.id).sort()).toEqual(['app.core', 'app~meta'])
    expect(list.docs.find((d) => d.id === 'app.core')!.data()).toEqual({ a: 1 })
    await coll.doc('app.core').delete()
    expect(rows.has('app.core')).toBe(false)
  })
})
