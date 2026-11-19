import { useCallback, useEffect, useRef, useState } from 'react'
import { RetellClient, type WebCallSession } from 'retell-client-js-sdk'

// Ivy's live voice for the coding phase: a Retell web call that starts after the workspace tour and runs until Submit or
// Leave. The candidate just talks to her. The page can also hand her a note ("they have done nothing for 30 seconds") and
// she acts on it, which is how she speaks up on her own.
//
// The SDK is pointed at /api/retell instead of Retell, so the API key stays on the server (see api/_retell.js).
// What the call does not report to the page: the words. Retell only streams the transcript to a client holding a
// key with call-write permission, which must not be in a browser, so the chat shows when she is speaking but not what
// she says. Whether she is speaking comes from the level of her audio.
export type RetellStatus = 'checking' | 'unavailable' | 'idle' | 'connecting' | 'live' | 'ended' | 'failed'

// Whether the server has Retell set up. Without it the page keeps the scripted Ivy.
export const retellAvailable = (): Promise<boolean> =>
  fetch('/api/retell')
    .then((r) => (r.ok ? r.json() : { ready: false }))
    .then((j: { ready?: boolean }) => !!j.ready)
    .catch(() => false)

const client = () =>
  new RetellClient({
    key: 'unused', // the server adds the real one
    fetch: (url, init) => fetch(`/api/retell?p=${encodeURIComponent(new URL(String(url)).pathname)}`, init),
  })

// Loudness of a block of audio samples, 0 to about 1.
const level = (s: Float32Array) => {
  let sum = 0
  for (const v of s) sum += v * v
  return Math.sqrt(sum / (s.length || 1))
}

export function useRetell({ onEnd }: { onEnd?: () => void } = {}) {
  const [status, setStatus] = useState<RetellStatus>('checking')
  const [speaking, setSpeaking] = useState(false)
  const api = useRef<RetellClient | null>(null)
  const session = useRef<WebCallSession | null>(null)
  const starting = useRef(false)
  const talking = useRef(false)
  const quietTimer = useRef(0)
  const endCb = useRef(onEnd)
  endCb.current = onEnd

  useEffect(() => {
    let on = true
    retellAvailable().then((ok) => on && setStatus(ok ? 'idle' : 'unavailable'))
    return () => {
      on = false
    }
  }, [])

  const markSpeaking = useCallback((v: boolean) => {
    window.clearTimeout(quietTimer.current)
    if (v) {
      if (!talking.current) setSpeaking((talking.current = true))
      // She counts as speaking until her audio has been quiet for a moment, so the gaps between words do not flicker.
      quietTimer.current = window.setTimeout(() => setSpeaking((talking.current = false)), 700)
    } else {
      quietTimer.current = window.setTimeout(() => setSpeaking((talking.current = false)), 300)
    }
  }, [])

  // Hang up, and make sure Retell stops billing even if the browser side was already gone.
  const stop = useCallback(() => {
    const s = session.current
    session.current = null
    starting.current = false
    window.clearTimeout(quietTimer.current)
    talking.current = false
    setSpeaking(false)
    if (s) {
      const id = s.callId
      void Promise.resolve(s.end()).catch(() => {})
      if (id) void api.current?.stopCall(id).catch(() => {})
    }
  }, [])

  // `vars` are the agent's dynamic variables: the role, the company and what the tickets are.
  const start = useCallback(
    (vars: Record<string, string>) => {
      if (session.current || starting.current) return
      starting.current = true
      setStatus('connecting')
      api.current ??= client()
      try {
        const s = api.current.createWebCall({
          agent_id: 'chosen-by-the-server',
          retell_llm_dynamic_variables: vars,
          audio: { emitRawAudioSamples: true },
          hooks: {
            onStatus: (st) => {
              if (st === 'live') setStatus('live')
            },
            onAgentStartTalking: () => markSpeaking(true),
            onAgentStopTalking: () => markSpeaking(false),
            onAudio: (samples) => {
              if (level(samples) > 0.015) markSpeaking(true)
            },
            onEnd: () => {
              const was = session.current === s
              session.current = null
              setSpeaking(false)
              setStatus('ended')
              if (was) endCb.current?.()
            },
            onError: (err) => {
              console.debug('[ivy retell] error', err.message)
              // Before it went live, an error means the call never started: the scripted Ivy carries on.
              setStatus((cur) => (cur === 'connecting' ? 'failed' : cur))
            },
          },
        })
        session.current = s
      } catch {
        starting.current = false
        setStatus('failed')
      }
    },
    [markSpeaking],
  )

  // A note for the agent, who speaks up on it if the candidate is not already speaking.
  const nudge = useCallback((note: string) => {
    const id = session.current?.callId
    if (!id) return Promise.resolve(false)
    return (api.current ?? (api.current = client()))
      .updateLiveCall(id, { call_control: { additional_context: note, trigger_response: true } })
      .then(() => true)
      .catch(() => false)
  }, [])

  const mute = useCallback((muted: boolean) => {
    const s = session.current
    if (!s) return
    if (muted) s.mute()
    else s.unmute()
  }, [])

  useEffect(() => stop, [stop])

  return { status, speaking, live: status === 'live', start, stop, nudge, mute }
}
