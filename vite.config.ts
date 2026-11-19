import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createConversation, endConversation, tavusReady } from './api/_tavus.js'
import { retellProxy, retellReady, transcriptStream, validCallId } from './api/_retell.js'

// Ivy's voice in local dev: /api/tts turns a line into mp3 with the key kept on the server. Two engines: ElevenLabs
// when ELEVENLABS_API_KEY is set, else Azure Speech (Neural) when AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are set.
// Without either the route answers 503 and the browser's own voice speaks instead.
const ELEVEN_MODEL = 'eleven_flash_v2_5'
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
        const { text, voiceId: requested } = JSON.parse(raw || '{}') as { text?: string; voiceId?: string }
        const voiceId = env.ELEVENLABS_VOICE_ID || requested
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
          r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
            method: 'POST',
            headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
            body: JSON.stringify({ text, model_id: ELEVEN_MODEL }),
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
          res.statusCode = 502
          return res.end(`${engine === 'elevenlabs' ? 'ElevenLabs' : 'Azure Speech'} error ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`)
        }
        res.setHeader('content-type', 'audio/mpeg')
        res.end(Buffer.from(await r.arrayBuffer()))
      })
    },
  }
}

// The Tavus video call in local dev: /api/conversation starts (POST) or ends (DELETE ?id=) the opening conversation with
// Ivy, with the key kept on the server. Same logic as the Vercel function, from api/_tavus.js.
function tavus(env: Record<string, string>): Plugin {
  return {
    name: 'ivy-tavus',
    configureServer(server) {
      server.middlewares.use('/api/conversation', async (req, res) => {
        const json = (status: number, body: unknown) => {
          res.statusCode = status
          res.setHeader('content-type', 'application/json')
          res.setHeader('cache-control', 'no-store')
          res.end(JSON.stringify(body))
        }
        if (req.method === 'GET') return json(200, { ready: tavusReady(env) })
        if (req.method === 'DELETE') {
          const r = await endConversation(env, new URL(req.url ?? '', 'http://localhost').searchParams.get('id'))
          return json(r.status, r.body)
        }
        if (req.method !== 'POST') return json(405, { error: 'Method not allowed' })
        let raw = ''
        for await (const chunk of req) raw += chunk
        let input = {}
        try {
          input = JSON.parse(raw || '{}')
        } catch {
          // a body that is not JSON is treated as empty, and the endpoint answers 400
        }
        const r = await createConversation(env, input)
        json(r.status, r.body)
      })
    },
  }
}

// Ivy's live voice agent in local dev: /api/retell is what the Retell SDK talks to in place of Retell, with the key kept here.
// Same logic as the Vercel function, from api/_retell.js. The page sends the Retell path it wants as `?p=`.
function retell(env: Record<string, string>): Plugin {
  return {
    name: 'ivy-retell',
    configureServer(server) {
      // The words of the live call, relayed from Retell as server-sent events (same as api/retell-transcript.js).
      server.middlewares.use('/api/retell-transcript', async (req, res) => {
        const id = new URL(req.url ?? '', 'http://localhost').searchParams.get('id')
        if (!retellReady(env)) return void ((res.statusCode = 503), res.end('Retell is not set up'))
        if (!validCallId(id)) return void ((res.statusCode = 400), res.end('Bad call id'))
        const stop = new AbortController()
        res.on('close', () => stop.abort())
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store, no-transform', connection: 'keep-alive' })
        const reader = transcriptStream(env, id as string, stop.signal).getReader()
        try {
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(value)
          }
        } catch {
          // the page went away
        }
        res.end()
      })
      server.middlewares.use('/api/retell', async (req, res) => {
        const send = (status: number, text: string) => {
          res.statusCode = status
          res.setHeader('content-type', 'application/json')
          res.setHeader('cache-control', 'no-store')
          res.end(text)
        }
        if (req.method === 'GET') return send(200, JSON.stringify({ ready: retellReady(env) }))
        if (req.method !== 'POST' && req.method !== 'PATCH') return send(405, JSON.stringify({ error: 'Method not allowed' }))
        let raw = ''
        for await (const chunk of req) raw += chunk
        let body: unknown = {}
        try {
          body = JSON.parse(raw || '{}')
        } catch {
          // a body that is not JSON is treated as empty
        }
        const path = new URL(req.url ?? '', 'http://localhost').searchParams.get('p') ?? ''
        const r = await retellProxy(env, req.method, path, body)
        send(r.status, r.text)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), tts(env), tavus(env), retell(env)],
    server: { port: 4212, strictPort: true },
  }
})
