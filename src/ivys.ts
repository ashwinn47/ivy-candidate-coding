import { KIND } from './kind'

// How Ivy looks (v330, Mani on 8 Dec: "introduce yourself as normal Ivy and then say you can choose alternate";
// "two humans, one female and male ... like six avatars"; "you need to also have the voice only version"; "you can't
// name your avatars ... I'm selecting what kind of avatar is going to personify me"). Coding 4 only. She is Ivy in
// every look: her own face (the default), two people, six characters, or her voice alone. Every look talks through
// Tavus (Aswin's choice on 8 Dec, as ElevenLabs has no credits): the people and her own face are Tavus video; for a
// character the call runs with the face named here only for its voice, and the picture shown is the character; voice
// only is her own Tavus voice with no picture. The characters are Microsoft's Fluent Emoji 3D (MIT licence,
// github.com/microsoft/fluentui-emoji), 256 px, in public/ivys/avatar. (v322 to v329 had five named faces offered on
// the landing page, each introducing themselves by name: replaced by this.)
export type IvyKind = 'video' | 'avatar' | 'voice'
export type IvyId = 'ivy' | 'woman' | 'man' | 'dino' | 'robot' | 'fox' | 'owl' | 'alien' | 'cat' | 'voice'
// `what`: for screen readers and the reports, never shown as a name. `face`: the Tavus face whose voice (and, for
// video, picture) she uses. `pic`: the card's picture; `round`: the small round picture of her, if any.
export type IvyOption = { id: IvyId; kind: IvyKind; what: string; face: string; words: RegExp; pic?: string; round?: string }
export const IVYS: IvyOption[] = [
  { id: 'ivy', kind: 'video', what: 'Ivy as she is', face: 'r6aee61efd1c', words: /\b(keep|same|stay|as you are|this one|no thanks|fine)\b/, pic: '/ivys/card/ivy.jpg', round: '/ivys/ivy.jpg' },
  { id: 'woman', kind: 'video', what: 'Ivy as a woman', face: 'rc2146c13e81', words: /\b(woman|female|lady|girl)\b/, pic: '/ivys/card/olivia.jpg', round: '/ivys/olivia.jpg' },
  { id: 'man', kind: 'video', what: 'Ivy as a man', face: 'ra066ab28864', words: /\b(man|male|guy|gentleman)\b/, pic: '/ivys/card/raj.jpg', round: '/ivys/raj.jpg' },
  { id: 'dino', kind: 'avatar', what: 'Ivy as a dinosaur', face: 'rf4703150052', words: /\b(dino|dinosaur|t ?rex)\b/, pic: '/ivys/avatar/dino.png' },
  { id: 'robot', kind: 'avatar', what: 'Ivy as a robot', face: 'rca8a38779a8', words: /\brobot\b/, pic: '/ivys/avatar/robot.png' },
  { id: 'fox', kind: 'avatar', what: 'Ivy as a fox', face: 'r9d30b0e55ac', words: /\bfox\b/, pic: '/ivys/avatar/fox.png' },
  { id: 'owl', kind: 'avatar', what: 'Ivy as an owl', face: 'r92debe21318', words: /\bowl\b/, pic: '/ivys/avatar/owl.png' },
  { id: 'alien', kind: 'avatar', what: 'Ivy as an alien', face: 'rdf61be0d4e1', words: /\balien\b/, pic: '/ivys/avatar/alien.png' },
  { id: 'cat', kind: 'avatar', what: 'Ivy as a cat', face: 'r1af76e94d00', words: /\b(cat|kitty|kitten)\b/, pic: '/ivys/avatar/cat.png' },
  { id: 'voice', kind: 'voice', what: 'Ivy as a voice only', face: 'r6aee61efd1c', words: /\b(voice|audio|no (video|picture|face)|just (talk|speak))\b/ },
]
export const ivyOf = (id: IvyId) => IVYS.find((v) => v.id === id) ?? IVYS[0]
// What a spoken answer picks, if anything ("the robot", "just your voice"). Her own look last, as "keep" is the
// fallback anyway.
export const ivyFrom = (said: string): IvyOption | null => [...IVYS.slice(1), IVYS[0]].find((v) => v.words.test(said.toLowerCase())) ?? null
// Whether this version offers the choice.
export const PICK_IVY = KIND === 'coding4'

// The look she has now. Every session starts as herself; the choice is not kept between sessions (she introduces
// herself as she is, then offers the others). A small store, so whatever draws her follows a change.
let now: IvyOption = IVYS[0]
const lookSubs = new Set<() => void>()
export const ivyNow = () => now
export const onIvyLook = (f: () => void) => (lookSubs.add(f), () => void lookSubs.delete(f))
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
