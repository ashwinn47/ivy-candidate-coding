import { useSyncExternalStore } from 'react'
import { KIND } from './kind'

// How Ivy looks (v330, Mani on 8 Dec: "introduce yourself as normal Ivy and then say you can choose alternate";
// "two humans, one female and male ... like six avatars"; "you need to also have the voice only version"; "you can't
// name your avatars ... I'm selecting what kind of avatar is going to personify me"). Coding 4 only. She is Ivy in
// every look: her own face (the default), two people, or her voice alone. Every look talks through Tavus (Aswin's
// choice on 8 Dec, as ElevenLabs has no credits): the people and her own face are Tavus video; voice only is her own
// Tavus voice with no picture. (v322 to v329 had five named faces offered on the landing page, each introducing
// themselves by name; v330 added six 3D emoji characters, removed in v331 at Aswin's ask.)
export type IvyKind = 'video' | 'voice'
export type IvyId = 'ivy' | 'woman' | 'man' | 'voice'
// `name` (v340, Aswin: "no need to mention Ivy anywhere in the flow ... add names to the ivy avatars"; Mani on 16 Dec:
// label them): on the card, and what she is called on screen while she has that look. `what`: for the reports. `face`: the Tavus face whose voice (and, for
// video, picture) she uses. `pic`: the card's picture; `round`: the small round picture of her, if any.
export type IvyOption = { id: IvyId; kind: IvyKind; name: string; what: string; face: string; words: RegExp; pic?: string; round?: string }
export const IVYS: IvyOption[] = [
  { id: 'ivy', kind: 'video', name: 'Mia', what: 'as she is', face: 'r6aee61efd1c', words: /\b(mia|as you (are|were)|original)\b/, pic: '/ivys/card/ivy.jpg', round: '/ivys/ivy.jpg' },
  { id: 'woman', kind: 'video', name: 'Olivia', what: 'a woman', face: 'rc2146c13e81', words: /\b(olivia|woman|female|lady|girl)\b/, pic: '/ivys/card/olivia.jpg', round: '/ivys/olivia.jpg' },
  { id: 'man', kind: 'video', name: 'Raj', what: 'a man', face: 'ra066ab28864', words: /\b(raj|man|male|guy|gentleman)\b/, pic: '/ivys/card/raj.jpg', round: '/ivys/raj.jpg' },
  { id: 'voice', kind: 'voice', name: 'Voice only', what: 'a voice only', face: 'r6aee61efd1c', words: /\b(voice|audio|no (video|picture|face)|just (talk|speak))\b/ },
]
export const ivyOf = (id: IvyId) => IVYS.find((v) => v.id === id) ?? IVYS[0]
// What a spoken answer picks, if anything ("Olivia", "the woman", "just your voice"). "Keep", or anything else, is no
// pick: she stays as she looks now (v341).
export const ivyFrom = (said: string): IvyOption | null => [...IVYS.slice(1), IVYS[0]].find((v) => v.words.test(said.toLowerCase())) ?? null
// Whether this version offers the choice.
export const PICK_IVY = KIND === 'coding4'

// The look she has now. Every session starts as herself; the choice is not kept between sessions (she introduces
// herself as she is, then offers the others). A small store, so whatever draws her follows a change.
let now: IvyOption = IVYS[0]
const lookSubs = new Set<() => void>()
export const ivyNow = () => now
export const onIvyLook = (f: () => void) => (lookSubs.add(f), () => void lookSubs.delete(f))
// What the candidate sees her called, and how she introduces herself (v344, Aswin: "don't say AI agent. give avatar
// names and let them introduce themselves by their name"): the name of the look she has. Her voice alone, and the
// versions with no looks to choose, are Mia. "Ivy" is our name for her and is nowhere in the flow.
export const agentName = () => (PICK_IVY && now.kind === 'video' ? now.name : IVYS[0].name)
export const useAgentName = () => useSyncExternalStore(onIvyLook, agentName)
export function setIvyLook(id: IvyId) {
  now = ivyOf(id)
  lookSubs.forEach((f) => f())
}

// Double-click to change (v322, UX-1356 item 4): a double click on Ivy, or on the candidate's avatar, asks the session
// to open the matching picker. A small store, so the picture that is double-clicked need not know the session.
export type Change = 'ivy' | 'you' | null
let asked: Change = null
const subs = new Set<() => void>()
export const askChange = (c: Change) => ((asked = c), subs.forEach((f) => f()))
export const onChange = (f: () => void) => (subs.add(f), () => void subs.delete(f))
export const changeAsked = () => asked
