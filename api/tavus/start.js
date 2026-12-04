import { cors, preflight } from '../_cors.js'
import { call, faceOf, findPal, key } from './_shared.js'
// A live conversation with the "Ivy" face in echo mode (v268): she says only the lines the page sends.
async function handlePOST(request) {
  if (!key()) return Response.json({ ready: false }, { status: 503 })
  try {
    const opts = await request.json().catch(() => ({}))
    const pal_id = await findPal()
    const r = await call('/conversations', { method: 'POST', body: JSON.stringify({ pal_id, face_id: faceOf(opts.face), conversation_name: 'Ivy candidate session', test_mode: !!opts.test, properties: { max_call_duration: 3600, participant_left_timeout: 20, participant_absent_timeout: 90 } }) })
    if (!r.ok) return Response.json({ error: r.status }, { status: 502 })
    return Response.json({ id: r.j?.conversation_id, url: r.j?.conversation_url, status: r.j?.status }, { headers: { 'cache-control': 'no-store' } })
  } catch (e) {
    return Response.json({ error: String(e).slice(0, 200) }, { status: 502 })
  }
}

export async function POST(request) {
  return cors(request, await handlePOST(request))
}

export function OPTIONS(request) {
  return preflight(request)
}
