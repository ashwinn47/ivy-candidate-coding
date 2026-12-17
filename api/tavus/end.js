import { cors, preflight } from '../_cors.js'
import { call, key } from './_shared.js'
// Ends a conversation, so it stops costing minutes (v268). The page sends it when the session ends or closes.
async function handlePOST(request) {
  if (!key()) return Response.json({ ready: false }, { status: 503 })
  const body = await request.text().catch(() => '')
  let id = ''
  try {
    id = JSON.parse(body || '{}').id || ''
  } catch {
    id = ''
  }
  if (!/^[a-z0-9]{6,40}$/i.test(id)) return Response.json({}, { status: 400 })
  const r = await call(`/conversations/${id}/end`, { method: 'POST' })
  return Response.json({ ended: r.ok })
}

export async function POST(request) {
  return cors(request, await handlePOST(request))
}

export function OPTIONS(request) {
  return preflight(request)
}
