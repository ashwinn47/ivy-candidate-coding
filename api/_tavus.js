// Shared by the Vercel function (api/conversation.js) and the local dev middleware (vite.config.ts), so both behave the
// same. The leading underscore keeps Vercel from deploying this file as a route. The API key never leaves the server.
const API = 'https://tavusapi.com/v2'

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max) : '')

export const tavusReady = (env) => !!(env.TAVUS_API_KEY && env.TAVUS_PAL_ID)

// Start the opening video conversation. Returns { status, body }: the body is { conversationId, url } on success.
export async function createConversation(env, input = {}) {
  if (!tavusReady(env)) return { status: 503, body: { error: 'Tavus is not set up' } }
  const name = clean(input.name, 80)
  const role = clean(input.role, 80)
  const company = clean(input.company, 80)
  if (!name) return { status: 400, body: { error: 'A candidate name is needed' } }
  const first = name.split(' ')[0]
  const maxSeconds = Math.min(Math.max(parseInt(env.TAVUS_MAX_CALL_SECONDS, 10) || 300, 60), 1800)

  const payload = {
    persona_id: env.TAVUS_PAL_ID,
    conversation_name: `Ivy interview, ${name}`,
    // The PAL's prompt reads the candidate from this; the greeting is the PAL's own, with the name added.
    conversational_context: `The candidate is ${name}. Address them as ${first}.${role ? ` The role is ${role}.` : ''}${company ? ` The company is ${company}.` : ''}`,
    custom_greeting: `Hi ${first}, it's good to meet you! I'm Ivy, the interviewer for this session; we'll have a short conversation first, then a coding exercise, so are you ready to begin?`,
    properties: {
      max_call_duration: maxSeconds, // hard cap, so a stuck demo cannot run up the bill
      participant_left_timeout: 10, // the call ends soon after the candidate leaves
      participant_absent_timeout: 60, // and if they never join
    },
  }
  if (env.TAVUS_REPLICA_ID) payload.replica_id = env.TAVUS_REPLICA_ID

  const r = await fetch(`${API}/conversations`, {
    method: 'POST',
    headers: { 'x-api-key': env.TAVUS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => null)
  if (!r) return { status: 502, body: { error: 'Could not reach Tavus' } }
  const data = await r.json().catch(() => null)
  if (!r.ok || !data?.conversation_url) {
    return { status: 502, body: { error: `Tavus error ${r.status}: ${String(data?.message ?? data?.error ?? 'unknown').slice(0, 200)}` } }
  }
  return { status: 200, body: { conversationId: data.conversation_id, url: data.conversation_url, maxSeconds } }
}

// End a conversation early (the candidate left, or the handoff happened). Quiet on failure: it is only cleanup.
export async function endConversation(env, id) {
  if (!tavusReady(env)) return { status: 503, body: { error: 'Tavus is not set up' } }
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id ?? '')) return { status: 400, body: { error: 'Bad conversation id' } }
  const r = await fetch(`${API}/conversations/${id}/end`, { method: 'POST', headers: { 'x-api-key': env.TAVUS_API_KEY } }).catch(() => null)
  return { status: 200, body: { ended: !!r?.ok } }
}
