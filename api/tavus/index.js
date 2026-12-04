import { cors, preflight } from '../_cors.js'
import { key } from './_shared.js'
// Whether a Tavus key is set (v268).
function handleGET() {
  return Response.json({ ready: !!key() }, { headers: { 'cache-control': 'no-store' } })
}

export async function GET(request) {
  return cors(request, await handleGET(request))
}

export function OPTIONS(request) {
  return preflight(request)
}
