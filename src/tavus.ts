import { useCallback, useEffect, useRef, useState } from 'react'
import Daily, { type DailyCall, type DailyEventObjectTrack } from '@daily-co/daily-js'

// The opening conversation with Ivy as a Tavus video call, joined through Daily. The server (api/conversation) creates
// the conversation and keeps the Tavus key; this hook joins it and reports what the page needs: Ivy's video, whether
// she is speaking, the words of both sides, and the end of the call (she ends it herself with the end_call tool when
// she says she is opening the workspace, or the time limit does).
export type TavusStatus = 'checking' | 'unavailable' | 'idle' | 'connecting' | 'live' | 'ended' | 'failed'

type Handlers = {
  onUtterance: (who: 'ivy' | 'you', text: string) => void
  onEnd: () => void
}

// Whether the server has Tavus set up. Without it the page keeps the scripted opening.
export const tavusAvailable = (): Promise<boolean> =>
  fetch('/api/conversation')
    .then((r) => (r.ok ? r.json() : { ready: false }))
    .then((j: { ready?: boolean }) => !!j.ready)
    .catch(() => false)

export function useTavus({ onUtterance, onEnd }: Handlers) {
  const [status, setStatus] = useState<TavusStatus>('checking')
  const [ivyVideo, setIvyVideo] = useState<MediaStream | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const call = useRef<DailyCall | null>(null)
  const conversationId = useRef<string | null>(null)
  const audioEl = useRef<HTMLAudioElement | null>(null)
  const closing = useRef(false)
  const finished = useRef(false)
  const starting = useRef(false)
  const speakingNow = useRef(false)
  const lastStop = useRef(0)
  // What Ivy is about to say arrives before she says it. Her lines wait here and go to the thread once she has finished
  // speaking; a line that shows up twice (or first as a part and then whole) is kept once.
  const pending = useRef<string[]>([])
  const pendingTimer = useRef(0)
  const handlers = useRef({ onUtterance, onEnd })
  handlers.current = { onUtterance, onEnd }
  const flush = useCallback(() => {
    window.clearTimeout(pendingTimer.current)
    const lines = pending.current
    pending.current = []
    for (const t of lines) handlers.current.onUtterance('ivy', t)
  }, [])
  const lastShown = useRef('')
  const hold = useCallback(
    (text: string) => {
      const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim()
      const last = pending.current[pending.current.length - 1] ?? lastShown.current
      if (last && norm(text) === norm(last)) return
      if (pending.current.length && norm(text).startsWith(norm(last))) pending.current[pending.current.length - 1] = text
      else pending.current.push(text)
      lastShown.current = text
      // If the stop event never comes, do not leave her words out of the thread for long.
      window.clearTimeout(pendingTimer.current)
      pendingTimer.current = window.setTimeout(flush, 15000)
    },
    [flush],
  )

  useEffect(() => {
    let on = true
    tavusAvailable().then((ok) => on && setStatus(ok ? 'idle' : 'unavailable'))
    return () => {
      on = false
    }
  }, [])

  // The call is over once, whichever way it ends: she hung up, Tavus ended it, the time ran out, or the line dropped.
  const finish = useCallback((as: 'ended' | 'failed') => {
    if (finished.current) return
    finished.current = true
    flush()
    setSpeaking(false)
    setStatus(as)
    if (as === 'ended') handlers.current.onEnd()
  }, [flush])

  const stop = useCallback(() => {
    const c = call.current
    call.current = null
    finished.current = true
    if (c) void c.leave().catch(() => {}).finally(() => c.destroy())
    audioEl.current?.remove()
    audioEl.current = null
    window.clearTimeout(pendingTimer.current)
    pending.current = []
    starting.current = false
    setIvyVideo(null)
    setSpeaking(false)
    const id = conversationId.current
    conversationId.current = null
    // Make sure Tavus stops billing, even when the candidate leaves in the middle of the call.
    if (id) void fetch(`/api/conversation?id=${encodeURIComponent(id)}`, { method: 'DELETE', keepalive: true }).catch(() => {})
  }, [])

  // She is wrapping up: the page opens the workspace once her last line has been said, not before. If she is speaking
  // it waits for her to stop; if she has only just stopped, a beat; otherwise it waits for her to start and finish, with a
  // limit so the demo never hangs.
  const startClosing = useCallback(() => {
    if (closing.current) return
    closing.current = true
    if (!speakingNow.current && Date.now() - lastStop.current < 2500) window.setTimeout(() => finish('ended'), 700)
    else window.setTimeout(() => finish('ended'), 15000)
  }, [finish])

  const start = useCallback(
    async (who: { role: string; company: string }) => {
      if (call.current || starting.current) return
      starting.current = true
      finished.current = false
      closing.current = false
      setStatus('connecting')
      try {
        const r = await fetch('/api/conversation', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(who) })
        const j = (await r.json()) as { conversationId?: string; url?: string; error?: string }
        if (!r.ok || !j.url) throw new Error(j.error ?? `Tavus answered ${r.status}`)
        conversationId.current = j.conversationId ?? null

        const c = Daily.createCallObject({ videoSource: false, subscribeToTracksAutomatically: true })
        call.current = c
        c.on('track-started', (e: DailyEventObjectTrack | undefined) => {
          if (!e || !e.participant || e.participant.local) return
          if (e.track.kind === 'video') setIvyVideo(new MediaStream([e.track]))
          if (e.track.kind === 'audio') {
            // Her voice plays through a hidden audio element; the join click is the gesture that lets it.
            audioEl.current ??= Object.assign(document.createElement('audio'), { autoplay: true })
            audioEl.current.srcObject = new MediaStream([e.track])
            document.body.appendChild(audioEl.current)
            void audioEl.current.play().catch(() => {})
          }
        })
        c.on('joined-meeting', () => setStatus('live'))
        // When the last other person in the room goes, the conversation is over (Ivy is the one who leaves).
        c.on('participant-left', (e) => {
          if (e && !e.participant.local && !Object.keys(c.participants()).some((id) => id !== 'local')) finish('ended')
        })
        c.on('left-meeting', () => finish(finished.current ? 'ended' : 'failed'))
        c.on('error', () => finish('failed'))
        c.on('app-message', (e) => {
          const m = (e?.data ?? {}) as { event_type?: string; properties?: { role?: string; speech?: string; name?: string } }
          switch (m.event_type) {
            case 'conversation.replica.started_speaking':
              speakingNow.current = true
              setSpeaking(true)
              break
            case 'conversation.replica.stopped_speaking':
              speakingNow.current = false
              lastStop.current = Date.now()
              setSpeaking(false)
              flush()
              // She has said her last line: a beat, then the hand over.
              if (closing.current) window.setTimeout(() => finish('ended'), 700)
              break
            case 'conversation.utterance': {
              const text = m.properties?.speech?.trim()
              if (!text) break
              if (m.properties?.role === 'user') {
                flush()
                handlers.current.onUtterance('you', text)
              } else {
                hold(text)
                // Her closing sentence is the cue as well, in case the tool call does not reach the page.
                if (/opening the workspace/i.test(text)) startClosing()
              }
              break
            }
            case 'conversation.tool_call':
              if (m.properties?.name === 'open_workspace' || m.properties?.name === 'end_call') startClosing()
              break
          }
          // Any other message that names the handoff tool counts too.
          if (m.event_type !== 'conversation.tool_call' && JSON.stringify(e?.data ?? '').includes('open_workspace')) startClosing()
        })
        await c.join({ url: j.url })
      } catch {
        stop()
        finished.current = false
        finish('failed')
      }
    },
    [finish, stop, flush, hold, startClosing],
  )

  const setMic = useCallback((on: boolean) => call.current?.setLocalAudio(on), [])
  useEffect(() => stop, [stop])

  return { status, ivyVideo, speaking, start, stop, setMic }
}
