// The Tavus video call on the deployed site: a Vercel function that starts (POST) or ends (DELETE ?id=) the opening
// conversation with Ivy, with the Tavus key kept on the server. GET says whether Tavus is set up, so the app can fall
// back to the scripted opening when it is not. The logic is shared with local dev in api/_tavus.js.
import { createConversation, endConversation, tavusReady } from './_tavus.js'

const send = ({ status, body }) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function GET() {
  return Response.json({ ready: tavusReady(process.env) })
}

export async function POST(request) {
  const input = await request.json().catch(() => ({}))
  return send(await createConversation(process.env, input))
}

export async function DELETE(request) {
  return send(await endConversation(process.env, new URL(request.url).searchParams.get('id')))
}
