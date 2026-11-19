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
  const handlers = useRef({ onUtterance, onEnd })
  handlers.current = { onUtterance, onEnd }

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
    setSpeaking(false)
    setStatus(as)
    if (as === 'ended') handlers.current.onEnd()
  }, [])

  const stop = useCallback(() => {
    const c = call.current
    call.current = null
    finished.current = true
    if (c) void c.leave().catch(() => {}).finally(() => c.destroy())
    audioEl.current?.remove()
    audioEl.current = null
    setIvyVideo(null)
    setSpeaking(false)
    const id = conversationId.current
    conversationId.current = null
    // Make sure Tavus stops billing, even when the candidate leaves in the middle of the call.
    if (id) void fetch(`/api/conversation?id=${encodeURIComponent(id)}`, { method: 'DELETE', keepalive: true }).catch(() => {})
  }, [])

  const start = useCallback(
    async (who: { name: string; role: string; company: string }) => {
      if (call.current) return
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
              setSpeaking(true)
              break
            case 'conversation.replica.stopped_speaking':
              setSpeaking(false)
              // She has said her last line and asked to end the call: hand over a beat after she stops.
              if (closing.current) window.setTimeout(() => finish('ended'), 400)
              break
            case 'conversation.utterance': {
              const text = m.properties?.speech?.trim()
              if (text) handlers.current.onUtterance(m.properties?.role === 'user' ? 'you' : 'ivy', text)
              break
            }
            case 'conversation.tool_call':
              if (m.properties?.name === 'end_call') {
                closing.current = true
                // If her last line is already done, or the stop event never comes, do not wait for long.
                window.setTimeout(() => finish('ended'), 9000)
              }
              break
          }
        })
        await c.join({ url: j.url })
      } catch {
        stop()
        finished.current = false
        finish('failed')
      }
    },
    [finish, stop],
  )

  const setMic = useCallback((on: boolean) => call.current?.setLocalAudio(on), [])
  useEffect(() => stop, [stop])

  return { status, ivyVideo, speaking, start, stop, setMic }
}
