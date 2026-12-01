// Ivy's voice on the deployed site: a Vercel function that turns a line into mp3 with the key kept on the server.
// Two engines: ElevenLabs when ELEVENLABS_API_KEY is set, else Azure Speech (Neural) when AZURE_SPEECH_KEY and
// AZURE_SPEECH_REGION are set. Without either the app uses the browser voice.
// v250 ("try more lively voice ... I don't want to feel like I'm talking to an agent"): the expressive model instead of
// the fastest one (flash), and settings that let the voice move: less stability (more rise and fall), some style,
// a touch quicker. Costs about twice the credits per character of flash.
const ELEVEN_MODEL = 'eleven_multilingual_v2'
const ELEVEN_SETTINGS = { stability: 0.32, similarity_boost: 0.8, style: 0.45, use_speaker_boost: true, speed: 1.06 }
const AZURE_VOICE = process.env.AZURE_SPEECH_VOICE || 'en-IN-NeerjaNeural'

const engine = () => (process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION ? 'azure' : null)
const xml = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])

export async function GET() {
  const e = engine()
  return Response.json({ ready: !!e, engine: e, voice: e === 'azure' ? AZURE_VOICE : undefined })
}

export async function POST(request) {
  const e = engine()
  if (!e) return new Response('No speech engine is set up', { status: 503 })
  const { text, voiceId } = await request.json().catch(() => ({}))
  if (!text || text.length > 2000) return new Response('Bad request', { status: 400 })
  if (e === 'elevenlabs') {
    if (!voiceId || !/^[A-Za-z0-9]{10,40}$/.test(voiceId)) return new Response('Bad request', { status: 400 })
    // With timestamps: the sound and the moment every character is said, so the words can be typed as spoken.
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: ELEVEN_MODEL, voice_settings: ELEVEN_SETTINGS }),
    })
    if (!r.ok) {
      const detail = await r.json().catch(() => null)
      return new Response(`ElevenLabs error ${r.status}: ${detail?.detail?.message ?? detail?.detail?.status ?? 'unknown'}`, { status: 502 })
    }
    const j = await r.json().catch(() => null)
    if (!j?.audio_base64) return new Response('ElevenLabs error: no sound', { status: 502 })
    return Response.json({ audio: j.audio_base64, chars: j.alignment?.characters, starts: j.alignment?.character_start_times_seconds }, { headers: { 'cache-control': 'no-store' } })
  }
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${AZURE_VOICE}"><prosody rate="+4%">${xml(text)}</prosody></voice></speak>`
  const r = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY, 'content-type': 'application/ssml+xml', 'x-microsoft-outputformat': 'audio-24khz-96kbitrate-mono-mp3', 'user-agent': 'ivy-candidate' },
    body: ssml,
  })
  if (!r.ok) return new Response(`Azure Speech error ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200) || 'unknown'}`, { status: 502 })
  return new Response(r.body, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } })
}
