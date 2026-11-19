// The words of the live call, on the deployed site: a Vercel function that relays Retell's transcript stream to the page as
// server-sent events, with the API key kept here (see transcriptStream in api/_retell.js). The page reconnects if it drops.
import { retellReady, transcriptStream, validCallId } from './_retell.js'

export const maxDuration = 300

export async function GET(request) {
  if (!retellReady(process.env)) return new Response('Retell is not set up', { status: 503 })
  const id = new URL(request.url).searchParams.get('id')
  if (!validCallId(id)) return new Response('Bad call id', { status: 400 })
  return new Response(transcriptStream(process.env, id, request.signal), {
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' },
  })
}
