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

// The words of a live call, relayed from Retell to the page as server-sent events. Retell streams a call's transcript over a
// WebSocket that wants a key with call-edit permission, so it is opened here, with the API key, and passed on: the key stays
// on the server and the page needs no key and no allowed domain. Each message is a { type, transcripts } frame, as Retell sends
// it: `transcript_snapshot` (everything so far, sent on every connect) and `transcript_updated` (one item, re-sent with the
// full text so far as a turn grows), then `call_ended`. The page merges the items by id. If the stream drops, the page
// reconnects and gets a fresh snapshot. `deps` is for tests.
export function transcriptStream(env, id, signal, deps = {}) {
  const WS = deps.WebSocket ?? globalThis.WebSocket
  const base = deps.base ?? 'wss://api.retellai.com'
  const enc = new TextEncoder()
  let ws
  let timer = 0
  let ping = 0
  let closed = false
  let attempts = 0
  let controller
  const finish = () => {
    if (closed) return
    closed = true
    clearInterval(ping)
    clearTimeout(timer)
    try {
      ws?.close()
    } catch {
      /* already closed */
    }
    try {
      controller.close()
    } catch {
      /* already closed */
    }
  }
  const open = () => {
    if (closed) return
    // The key rides in the subprotocol list, "bearer" first: the server echoes only the first, and that must not be the key.
    ws = new WS(`${base}/v2/monitor-call/${id}`, ['bearer', env.RETELL_API_KEY])
    ws.onmessage = (ev) => {
      let m
      try {
        m = JSON.parse(String(ev.data))
      } catch {
        return
      }
      attempts = 0
      controller.enqueue(enc.encode(`data: ${JSON.stringify(m)}\n\n`))
      if (m?.type === 'call_ended') finish()
    }
    ws.onclose = (ev) => {
      if (closed) return
      // 4004: the call has not gone live yet; try again for a while. Anything else ends the stream and the page decides.
      if (ev.code === 4004 && attempts++ < 30) timer = setTimeout(open, 1000)
      else finish()
    }
    ws.onerror = () => {}
  }
  return new ReadableStream({
    start(c) {
      controller = c
      // A comment now and then keeps proxies from closing a quiet stream.
      ping = setInterval(() => {
        try {
          c.enqueue(enc.encode(': ping\n\n'))
        } catch {
          finish()
        }
      }, 15000)
      signal?.addEventListener('abort', finish)
      open()
    },
    cancel: finish,
  })
}

export const validCallId = (id) => /^[A-Za-z0-9_-]{6,80}$/.test(id ?? '')
