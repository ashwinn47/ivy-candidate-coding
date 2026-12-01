import { key } from './_shared.js'
// Whether a Tavus key is set (v268).
export function GET() {
  return Response.json({ ready: !!key() }, { headers: { 'cache-control': 'no-store' } })
}
