import posthog from 'posthog-js'

// What testers do, sent to PostHog: named events with a few facts each, and a replay of the session.
// It is for test sessions with people who have been told. It is off unless the page was built with a project
// key (`VITE_POSTHOG_KEY`, or `POSTHOG_KEY`), and it is started only by the app itself (main.tsx), so Storybook and the checks
// that run the components send nothing.
//
// Who: a tester's link carries their name, `?u=priya`. It is kept in this browser, so a second visit is the same
// person. Without it the visitor is anonymous. `?track=off` turns everything off for that visit (for a demo, or
// a check against the live link).
//
// The replay shows the page as it was, with three things kept out of it: the camera picture (video is blocked),
// whatever is typed into a field (inputs are masked: the terminal, the chat box, the feedback box), and the text
// of the code editor and of the candidate's own chat messages (masked). Ivy's lines and the rest of the page read
// as they are, so a replay shows where someone was and what they pressed. Replay and heat maps also have to be
// turned on in the PostHog project's settings: the page asks the project whether to record.
//
// What is never sent in an event: what the tester typed or said, and their code. The one exception is the
// comment they write on the feedback page, which is written for us to read.

// Both are put in by the build (vite.config.ts), from VITE_POSTHOG_KEY or POSTHOG_KEY, and the same for the host.
declare const __POSTHOG_KEY__: string
declare const __POSTHOG_HOST__: string
const KEY = __POSTHOG_KEY__ || undefined
// PostHog keeps a project in the US or in the EU: https://us.i.posthog.com (the default here) or
// https://eu.i.posthog.com.
const HOST = __POSTHOG_HOST__ || 'https://us.i.posthog.com'
const WHO_KEY = 'ivy-tester'
export const APP_VERSION = 'v150'

type Props = Record<string, string | number | boolean | null | string[] | undefined>
type Sent = { event: string; props: Props; at: number }
declare global {
  interface Window {
    // Every event of this visit, in order, whether or not it was sent anywhere: for the checks, and for looking
    // at what a session would report.
    __events?: Sent[]
  }
}

let on = false
let t0 = Date.now()

// The tester's name from the link, kept for later visits. A name is letters, digits, dot, dash or underscore.
function tester(): string | null {
  const q = new URLSearchParams(window.location.search).get('u')
  const clean = q && /^[\w.-]{1,40}$/.test(q) ? q.toLowerCase() : null
  try {
    if (clean) window.localStorage.setItem(WHO_KEY, clean)
    return clean ?? window.localStorage.getItem(WHO_KEY)
  } catch {
    return clean
  }
}

// Called once, by the app's entry. Without a key, or with `?track=off`, nothing leaves the browser; the events
// are still kept in `window.__events`.
export function initAnalytics() {
  t0 = Date.now()
  window.__events = []
  const params = new URLSearchParams(window.location.search)
  if (!KEY || params.get('track') === 'off' || params.has('demo')) return
  posthog.init(KEY, {
    api_host: HOST,
    persistence: 'localStorage',
    // Only what the app names is sent: no automatic clicks, page views or page leaves as events.
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    disable_surveys: true,
    // Replay, and clicks for heat maps (both also need turning on in the project).
    disable_session_recording: false,
    enable_heatmaps: true,
    enable_recording_console_log: false,
    session_recording: {
      // The camera picture and any sound are kept out.
      blockSelector: 'video, audio',
      // Fields are masked. Of the text on the page, only the code and the candidate's own words are masked.
      maskAllInputs: true,
      maskTextSelector: '.monaco-editor, .monaco-editor *, [data-msg="you"], [data-msg="you"] *, [data-call-voice], [data-call-voice] *',
    },
  })
  const who = tester()
  if (who) posthog.identify(who, { name: who, tester: who })
  posthog.register({ app: 'ivy-candidate-stage', app_version: APP_VERSION, tester: who ?? 'anonymous', viewport: `${window.innerWidth}x${window.innerHeight}` })
  on = true
}

// One thing that happened. `since_open` is the seconds since the page opened, on every event.
export function track(event: string, props: Props = {}) {
  const all = { ...props, since_open: Math.round((Date.now() - t0) / 1000) }
  window.__events?.push({ event, props: all, at: Date.now() })
  if (on) posthog.capture(event, all)
}

// Something that is reported once in a visit however often the page draws it (a page that was seen).
const once = new Set<string>()
export function trackOnce(event: string, props: Props = {}) {
  if (once.has(event)) return
  once.add(event)
  track(event, props)
}

// A fact about the whole visit, added to every event from here on (which walkthrough, that the presenter's
// strip was opened).
export function remember(props: Props) {
  if (on) posthog.register(props)
}

// Seconds since a moment, for "how long did this step take".
export const secondsSince = (ms: number) => Math.round((Date.now() - ms) / 1000)
