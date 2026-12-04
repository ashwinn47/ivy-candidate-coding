// Two ways the same code is published.
// The prototype (the first link): the session can be driven for a showing. The presenter's strip opens on `v`,
// it can play the candidate's part, `?demo` plays the whole session, `?at=` opens it at a step, and the S key
// switches the walkthrough.
// The application (`LIVE`): none of that is there. The candidate does every step themselves and Ivy answers what
// they do and what they ask. Ivy's voice is on from the start. It is chosen when the page is built, by `VITE_LIVE`
// (or `LIVE`) in the environment; while developing, `?live` in the address turns it on for that visit.
declare const __LIVE__: boolean
export const LIVE: boolean = __LIVE__ || (import.meta.env.DEV && new URLSearchParams(window.location.search).has('live'))
