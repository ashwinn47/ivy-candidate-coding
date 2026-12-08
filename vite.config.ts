import { defineConfig, loadEnv, type Plugin } from 'vite'
import { makeAvatar } from './api/_avatar.js'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Ivy's voice in local dev: /api/tts turns a line into mp3 with the key kept on the server (ElevenLabs also gives
// the moment each character is said, sent on as JSON beside the sound). Two engines: ElevenLabs
// when ELEVENLABS_API_KEY is set, else Azure Speech (Neural) when AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are set.
// Without either the route answers 503 and the browser's own voice speaks instead.
// v251 ("a more lively human like voice ... to have a fun conversation"): ElevenLabs v3, the most human of its
// models, at its "Creative" stability (0; v3 takes only 0, 0.5 or 1), so it laughs, lifts and warms where the line
// asks. It performs cues in square brackets ("[laughs softly]", "[warmly]"), which the app never shows. Slower to make
// a line than flash (about 2.4 seconds for a sentence) and dearer; the word timings still come back.
// (v250 was eleven_multilingual_v2 with stability 0.32, style 0.45; before that eleven_flash_v2_5.)
const ELEVEN_MODEL = 'eleven_v3'
const ELEVEN_SETTINGS = { stability: 0 }
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] as string)
function tts(env: Record<string, string>): Plugin {
  const engine = env.ELEVENLABS_API_KEY ? 'elevenlabs' : env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION ? 'azure' : null
  const azureVoice = env.AZURE_SPEECH_VOICE || 'en-IN-NeerjaNeural'
  return {
    name: 'ivy-tts',
    configureServer(server) {
      server.middlewares.use('/api/tts', async (req, res) => {
        if (req.method === 'GET') {
          res.setHeader('content-type', 'application/json')
          return res.end(JSON.stringify({ ready: !!engine, engine, voice: engine === 'azure' ? azureVoice : undefined }))
        }
        if (!engine) {
          res.statusCode = 503
          return res.end('No speech engine is set up')
        }
        let raw = ''
        for await (const chunk of req) raw += chunk
        const { text, voiceId } = JSON.parse(raw || '{}') as { text?: string; voiceId?: string }
        if (!text || text.length > 2000) {
          res.statusCode = 400
          return res.end('Bad request')
        }
        let r: Response
        if (engine === 'elevenlabs') {
          if (!voiceId || !/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
            res.statusCode = 400
            return res.end('Bad request')
          }
          // With timestamps: the sound and the moment every character is said, so the words can be typed as spoken.
          r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
            method: 'POST',
            headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
            body: JSON.stringify({ text, model_id: ELEVEN_MODEL, voice_settings: ELEVEN_SETTINGS }),
          })
        } else {
          const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${azureVoice}"><prosody rate="+4%">${xml(text)}</prosody></voice></speak>`
          r = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
            method: 'POST',
            headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY, 'content-type': 'application/ssml+xml', 'x-microsoft-outputformat': 'audio-24khz-96kbitrate-mono-mp3', 'user-agent': 'ivy-candidate' },
            body: ssml,
          })
        }
        if (!r.ok) {
          // Too many at once (the plan allows three) is passed on as 429, so the page waits and tries again (v252).
          res.statusCode = r.status === 429 ? 429 : 502
          return res.end(`${engine === 'elevenlabs' ? 'ElevenLabs' : 'Azure Speech'} error ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`)
        }
        if (engine === 'elevenlabs') {
          const j = (await r.json()) as { audio_base64?: string; alignment?: { characters?: string[]; character_start_times_seconds?: number[] } }
          res.setHeader('content-type', 'application/json')
          return res.end(JSON.stringify({ audio: j.audio_base64, chars: j.alignment?.characters, starts: j.alignment?.character_start_times_seconds }))
        }
        res.setHeader('content-type', 'audio/mpeg')
        res.end(Buffer.from(await r.arrayBuffer()))
      })
    },
  }
}

// Tavus, Ivy as a realistic video (v255): the key stays here, on the dev server.
// GET /api/tavus: whether a key is set. GET /api/tavus/replicas: the plan's video faces (names and ids only).
// POST /api/tavus/start: a live conversation with the "Ivy" face in echo mode (she says only the lines the page sends;
// no Tavus model talks for her), on a PAL made once on the account and found again by its name. Answers with the
// call's address. POST /api/tavus/end {id}: ends it, so it stops costing minutes.
const TAVUS = 'https://tavusapi.com/v2'
const IVY_FACE = 'r991fc9af2be' // the stock face named "Ivy"
// v303 (Aswin: "heres the face id from tavus - r6aee61efd1c, apply it for ivy in coding 4"): the faces a page may ask
// for by id; anything else gets the stock Ivy.
// v322 (UX-1356, pick your Ivy): the four stock faces Coding 4 offers beside it (Olivia, Anna, Raj, Benjamin).
const FACES = [IVY_FACE, 'r6aee61efd1c', 'rc2146c13e81', 'ra066ab28864', 'rf4703150052', 'rca8a38779a8', 'r9d30b0e55ac', 'r92debe21318', 'rdf61be0d4e1', 'r1af76e94d00']
const faceOf = (asked: unknown) => (typeof asked === 'string' && FACES.includes(asked) ? asked : IVY_FACE)
const PAL_NAME = 'Ivy candidate app (echo)'
function tavus(env: Record<string, string>): Plugin {
  const key = env.TAVUS_API_KEY
  let pal: string | null = null
  const call = async (path: string, init?: RequestInit) => {
    const r = await fetch(TAVUS + path, { ...init, headers: { 'x-api-key': key, 'content-type': 'application/json', ...(init?.headers ?? {}) } })
    const j = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return { ok: r.ok, status: r.status, j }
  }
  const findPal = async (): Promise<string> => {
    if (pal) return pal
    const list = await call('/pals?limit=100')
    const rows = ((list.j?.data as Record<string, unknown>[] | undefined) ?? [])
    const got = rows.find((x) => (x.pal_name ?? x.persona_name) === PAL_NAME)
    if (got) return (pal = String(got.pal_id ?? got.persona_id))
    const made = await call('/pals', { method: 'POST', body: JSON.stringify({ pal_name: PAL_NAME, pipeline_mode: 'echo', default_face_id: IVY_FACE }) })
    if (!made.ok) throw new Error(`PAL ${made.status}: ${JSON.stringify(made.j).slice(0, 200)}`)
    return (pal = String(made.j?.pal_id ?? made.j?.persona_id))
  }
  const body = (req: import('http').IncomingMessage) => new Promise<string>((res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => res(b)) })
  return {
    name: 'ivy-tavus',
    configureServer(server) {
      server.middlewares.use('/api/tavus', async (req, res) => {
        res.setHeader('content-type', 'application/json')
        if (!key) return res.end(JSON.stringify({ ready: false }))
        const url = req.url ?? '/'
        try {
          if (req.method === 'GET' && (url === '/' || url === '')) return res.end(JSON.stringify({ ready: true }))
          if (req.method === 'GET' && url.startsWith('/replicas')) {
            const r = await call('/replicas?limit=100&verbose=true')
            const rows = (r.j?.data as { replica_id: string; replica_name: string; replica_type?: string; status?: string }[] | undefined) ?? []
            res.statusCode = r.ok ? 200 : 502
            return res.end(JSON.stringify(r.ok ? rows.map((x) => ({ id: x.replica_id, name: x.replica_name, type: x.replica_type, status: x.status })) : { error: r.status }))
          }
          // The Ivy face's own preview clip and image addresses, if Tavus gives them (v272: a still of her for the
          // landing page). Addresses only; no key.
          if (req.method === 'GET' && url.startsWith('/face')) {
            const r = await call(`/replicas/${faceOf(new URLSearchParams(url.split('?')[1] ?? '').get('face'))}?verbose=true`)
            const j = (r.j ?? {}) as Record<string, unknown>
            const pick = Object.fromEntries(Object.entries(j).filter(([k, v]) => typeof v === 'string' && /(thumbnail|image|video_url|preview)/i.test(k)))
            return res.end(JSON.stringify({ ok: r.ok, ...pick }))
          }
          if (req.method === 'POST' && url.startsWith('/start')) {
            const opts = JSON.parse((await body(req)) || '{}') as { test?: boolean; face?: string }
            const pal_id = await findPal()
            const r = await call('/conversations', { method: 'POST', body: JSON.stringify({ pal_id, face_id: faceOf(opts.face), conversation_name: 'Ivy candidate session', test_mode: !!opts.test, properties: { max_call_duration: 3600, participant_left_timeout: 20, participant_absent_timeout: 90 } }) })
            res.statusCode = r.ok ? 200 : 502
            return res.end(JSON.stringify(r.ok ? { id: r.j?.conversation_id, url: r.j?.conversation_url, status: r.j?.status } : { error: r.status, detail: JSON.stringify(r.j).slice(0, 300) }))
          }
          if (req.method === 'POST' && url.startsWith('/end')) {
            const { id } = JSON.parse((await body(req)) || '{}') as { id?: string }
            if (!id || !/^[a-z0-9]{6,40}$/i.test(id)) return ((res.statusCode = 400), res.end('{}'))
            const r = await call(`/conversations/${id}/end`, { method: 'POST' })
            return res.end(JSON.stringify({ ended: r.ok }))
          }
          res.statusCode = 404
          res.end('{}')
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: String(e).slice(0, 300) }))
        }
      })
    },
  }
}

// The candidate's avatar from their camera (v322, UX-1356 item 5): GET /api/avatar says whether the image model is set
// up (OPENAI_API_KEY), POST {image, style} answers {image}, one style a call. The key stays here. See api/_avatar.js.
function avatar(env: Record<string, string>): Plugin {
  const key = env.OPENAI_API_KEY
  return {
    name: 'ivy-avatar',
    configureServer(server) {
      server.middlewares.use('/api/avatar', async (req, res) => {
        res.setHeader('content-type', 'application/json')
        if (req.method === 'GET') return res.end(JSON.stringify({ ready: !!key }))
        if (!key) return ((res.statusCode = 503), res.end(JSON.stringify({ error: 'The image model is not set up' })))
        let raw = ''
        for await (const c of req) raw += c
        try {
          const { image, style } = JSON.parse(raw || '{}') as { image?: string; style?: string }
          const out = await makeAvatar(key, image, style, env.OPENAI_IMAGE_MODEL)
          if (!out.image) res.statusCode = out.status ?? 502
          res.end(JSON.stringify(out.image ? { image: out.image } : { error: out.error }))
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: String(e).slice(0, 300) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // The PostHog project key and host, for the page (see src/analytics.ts). The key is PostHog's public one: it
    // names the project events go to and can read nothing. It is taken under either name, with or without the
    // VITE_ prefix, because Vercel offers to store it as POSTHOG_KEY. Only these two values are put in the page.
    define: {
      // The application, as against the prototype (see src/mode.ts).
      __LIVE__: JSON.stringify(!!(env.VITE_LIVE || env.LIVE)),
      // Where Ivy's server is (src/api.ts): here, the page's own.
      __API_BASE__: JSON.stringify(''),
      __POSTHOG_KEY__: JSON.stringify(env.VITE_POSTHOG_KEY || env.POSTHOG_KEY || ''),
      __POSTHOG_HOST__: JSON.stringify(env.VITE_POSTHOG_HOST || env.POSTHOG_HOST || ''),
    },
    plugins: [react(), tailwindcss(), tts(env), tavus(env), avatar(env)],
    server: { port: 4212, strictPort: true },
  }
})
