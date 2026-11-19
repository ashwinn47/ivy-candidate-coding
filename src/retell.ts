import { useCallback, useEffect, useRef, useState } from 'react'
import { RetellClient, type WebCallSession } from 'retell-client-js-sdk'

// Ivy's live voice for the coding phase: a Retell web call that starts after the workspace tour and runs until Submit or
// Leave. The candidate just talks to her. The page can also hand her a note ("they have done nothing for 30 seconds") and
// she acts on it, which is how she speaks up on her own.
//
// The SDK is pointed at /api/retell instead of Retell, so the API key stays on the server (see api/_retell.js).
// The words come from our own server, which relays Retell's transcript stream (see transcriptStream in api/_retell.js): that
// stream wants a key that must not be in a browser, so the page asks the server for it as server-sent events. Whether she is
// speaking comes from the level of her audio, since the transcript does not say when anyone starts or stops.
export type RetellStatus = 'checking' | 'unavailable' | 'idle' | 'connecting' | 'live' | 'ended' | 'failed'
// A turn in progress: whose it is and the words so far (it grows until the person stops).
export type Turn = { who: 'ivy' | 'you'; text: string }
type Item = { id: string; who: 'ivy' | 'you'; text: string; t: number }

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

export function useRetell({ onEnd, onLine }: { onEnd?: () => void; onLine?: (who: 'ivy' | 'you', text: string) => void } = {}) {
  const [status, setStatus] = useState<RetellStatus>('checking')
  const [speaking, setSpeaking] = useState(false)
  const api = useRef<RetellClient | null>(null)
  const session = useRef<WebCallSession | null>(null)
  const starting = useRef(false)
  const talking = useRef(false)
  const quietTimer = useRef(0)
  const endCb = useRef(onEnd)
  endCb.current = onEnd
  const lineCb = useRef(onLine)
  lineCb.current = onLine
  // The words of the call: items by id (a turn is re-sent with its full text as it grows), the ones already in the thread,
  // and the turn in progress. A turn is done when someone else speaks or it has not grown for a moment.
  const [partial, setPartial] = useState<Turn | null>(null)
  const items = useRef(new Map<string, Item>())
  const committed = useRef(new Set<string>())
  const source = useRef<EventSource | null>(null)
  const commitTimer = useRef(0)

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
      if (!talking.current) {
        console.debug('[ivy retell] she is speaking')
        setSpeaking((talking.current = true))
      }
      // She counts as speaking until her audio has been quiet for a moment, so the gaps between words do not flicker.
      quietTimer.current = window.setTimeout(() => setSpeaking((talking.current = false)), 700)
    } else {
      quietTimer.current = window.setTimeout(() => setSpeaking((talking.current = false)), 300)
    }
  }, [])

  const commit = useCallback((it: Item) => {
    if (committed.current.has(it.id)) return
    committed.current.add(it.id)
    lineCb.current?.(it.who, it.text)
  }, [])
  const commitLast = useCallback(() => {
    window.clearTimeout(commitTimer.current)
    const list = [...items.current.values()].sort((x, y) => x.t - y.t)
    for (const it of list) commit(it)
    setPartial(null)
  }, [commit])
  const merge = useCallback(
    (incoming: { id?: string; role?: string; content?: string; time_sec?: number }[] | undefined) => {
      for (const it of incoming ?? []) {
        // Only the two people talking: tool calls and our own WATCHER notes ("injected") are not part of the conversation.
        if (!it.id || (it.role !== 'agent' && it.role !== 'user')) continue
        const text = (it.content ?? '').trim()
        if (text) items.current.set(it.id, { id: it.id, who: it.role === 'agent' ? 'ivy' : 'you', text, t: it.time_sec ?? 0 })
      }
      const list = [...items.current.values()].sort((x, y) => x.t - y.t)
      const current = list[list.length - 1]
      for (const it of list) if (it !== current) commit(it)
      window.clearTimeout(commitTimer.current)
      if (current && !committed.current.has(current.id)) {
        setPartial({ who: current.who, text: current.text })
        commitTimer.current = window.setTimeout(commitLast, 1500)
      } else setPartial(null)
    },
    [commit, commitLast],
  )
  const watchWords = useCallback(
    (callId: string) => {
      source.current?.close()
      const es = new EventSource(`/api/retell-transcript?id=${encodeURIComponent(callId)}`)
      source.current = es
      es.onmessage = (e) => {
        let m: { type?: string; transcripts?: Parameters<typeof merge>[0] }
        try {
          m = JSON.parse(e.data)
        } catch {
          return
        }
        if (m.type === 'transcript_snapshot' || m.type === 'transcript_updated') merge(m.transcripts)
        else if (m.type === 'call_ended') {
          commitLast()
          es.close()
        }
      }
      // A refused stream does not retry by itself, and a dropped one does; either way the call goes on without the words.
      es.onerror = () => console.debug('[ivy retell] transcript stream interrupted')
    },
    [merge, commitLast],
  )

  // Hang up, and make sure Retell stops billing even if the browser side was already gone.
  const stop = useCallback(() => {
    const s = session.current
    session.current = null
    starting.current = false
    window.clearTimeout(quietTimer.current)
    talking.current = false
    setSpeaking(false)
    commitLast()
    source.current?.close()
    source.current = null
    items.current.clear()
    committed.current.clear()
    if (s) {
      const id = s.callId
      void Promise.resolve(s.end()).catch(() => {})
      if (id) void api.current?.stopCall(id).catch(() => {})
    }
  }, [commitLast])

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
              if (st === 'live') {
                setStatus('live')
                const id = session.current?.callId
                if (id) watchWords(id)
              }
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
    [markSpeaking, watchWords],
  )

  // A note for the agent, who speaks up on it if the candidate is not already speaking.
  const nudge = useCallback((note: string) => {
    const id = session.current?.callId
    if (!id) return Promise.resolve(false)
    return (api.current ?? (api.current = client()))
      .updateLiveCall(id, { call_control: { additional_context: note, trigger_response: true } })
      .then(() => {
        console.debug('[ivy retell] note sent:', note.slice(0, 90))
        return true
      })
      .catch((err: { status?: number; message?: string }) => {
        console.debug('[ivy retell] note NOT sent:', err.status ?? '', err.message ?? err)
        return false
      })
  }, [])

  const mute = useCallback((muted: boolean) => {
    const s = session.current
    if (!s) return
    if (muted) s.mute()
    else s.unmute()
  }, [])

  useEffect(() => stop, [stop])

  return { status, speaking, partial, live: status === 'live', start, stop, nudge, mute }
}
