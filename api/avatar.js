import { cors, preflight } from './_cors.js'
import { avatarKey, makeAvatar } from './_avatar.js'
// The candidate's avatar from their camera, on the deployed site (v322): GET says whether the image model is set up,
// POST {image, style} answers {image}. The key stays on the server.
export const maxDuration = 60

async function handleGET() {
  return Response.json({ ready: !!avatarKey() }, { headers: { 'cache-control': 'no-store' } })
}

async function handlePOST(request) {
  const key = avatarKey()
  if (!key) return Response.json({ error: 'The image model is not set up' }, { status: 503 })
  const { image, style } = await request.json().catch(() => ({}))
  const out = await makeAvatar(key, image, style, process.env.OPENAI_IMAGE_MODEL)
  return out.image ? Response.json(out, { headers: { 'cache-control': 'no-store' } }) : Response.json({ error: out.error }, { status: out.status })
}

export async function GET(request) {
  return cors(request, await handleGET())
}
export async function POST(request) {
  return cors(request, await handlePOST(request))
}
export function OPTIONS(request) {
  return preflight(request)
}
