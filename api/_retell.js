// Shared by the Vercel function (api/retell.js) and the local dev middleware (vite.config.ts). The Retell SDK in the
// browser is pointed here instead of at Retell, so the API key never leaves the server, and only the three calls the
// page needs are let through: start the call, add a note to the live call, stop it. The agent is the one in
// RETELL_AGENT_ID whatever the page asks for. The leading underscore keeps Vercel from deploying this file as a route.
const API = 'https://api.retellai.com'
const ID = '[A-Za-z0-9_-]{6,80}'

export const retellReady = (env) => !!(env.RETELL_API_KEY && env.RETELL_AGENT_ID)

// Dynamic variables for the agent's prompt: short strings only.
const cleanVars = (v) => {
  const out = {}
  if (!v || typeof v !== 'object') return out
  for (const [k, val] of Object.entries(v).slice(0, 20)) {
    if (/^[a-z_][a-z0-9_]{0,40}$/i.test(k) && (typeof val === 'string' || typeof val === 'number')) out[k] = String(val).slice(0, 1000)
  }
  return out
}

// What the page may say to a live call: a note for the agent to act on, nothing else (no metadata or storage changes).
const cleanUpdate = (b) => {
  const cc = b && typeof b === 'object' ? b.call_control : null
  if (!cc || typeof cc.additional_context !== 'string' || !cc.additional_context.trim()) return null
  return { call_control: { additional_context: cc.additional_context.slice(0, 2000), trigger_response: cc.trigger_response === true } }
}

// `path` is the Retell path the SDK asked for. Returns { status, text }: Retell's own answer, passed on as it came.
export async function retellProxy(env, method, path, body) {
  if (!retellReady(env)) return { status: 503, text: JSON.stringify({ error: 'Retell is not set up' }) }
  let payload
  if (method === 'POST' && path === '/v3/create-web-call') {
    payload = { agent_id: env.RETELL_AGENT_ID, retell_llm_dynamic_variables: cleanVars(body?.retell_llm_dynamic_variables), metadata: { app: 'ivy-candidate' } }
  } else if (method === 'PATCH' && new RegExp(`^/v2/update-live-call/${ID}$`).test(path)) {
    payload = cleanUpdate(body)
    if (!payload) return { status: 400, text: JSON.stringify({ error: 'Nothing to send' }) }
  } else if (method === 'POST' && new RegExp(`^/v2/stop-call/${ID}$`).test(path)) {
    payload = undefined
  } else {
    return { status: 403, text: JSON.stringify({ error: 'Not allowed' }) }
  }
  const headers = { Authorization: `Bearer ${env.RETELL_API_KEY}` }
  if (payload !== undefined) headers['content-type'] = 'application/json'
  const r = await fetch(API + path, { method, headers, body: payload === undefined ? undefined : JSON.stringify(payload) }).catch(() => null)
  if (!r) return { status: 502, text: JSON.stringify({ error: 'Could not reach Retell' }) }
  return { status: r.status, text: await r.text().catch(() => '') }
}
