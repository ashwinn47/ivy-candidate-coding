// Ivy's live voice agent for the coding phase, on the deployed site: a Vercel function the Retell SDK talks to in place of
// Retell, with the API key kept here (see api/_retell.js for what it lets through). GET says whether Retell is set up, so
// the app can fall back to the scripted Ivy when it is not. The page sends the Retell path it wants as `?p=`.
import { retellProxy, retellReady } from './_retell.js'

const pass = async (request) => {
  const path = new URL(request.url).searchParams.get('p') ?? ''
  const body = request.method === 'POST' || request.method === 'PATCH' ? await request.json().catch(() => ({})) : undefined
  const r = await retellProxy(process.env, request.method, path, body)
  return new Response(r.text || null, { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
}

export async function GET() {
  return Response.json({ ready: retellReady(process.env) })
}
export const POST = pass
export const PATCH = pass
