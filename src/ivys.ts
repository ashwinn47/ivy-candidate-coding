import { KIND } from './kind'

// Pick your Ivy (v322, UX-1356 item 6; Mani and Deepak on 4 Dec: "let the candidate switch Ivy, male or female,
// 4 or 5 options, each with a matching voice"; Aswin chose Tavus video faces). Coding 4 only, where Ivy is a Tavus
// video: the face Aswin made for her, and four of Tavus's stock faces. Each speaks in its own Tavus voice, so face
// and voice always match. Ivy keeps her name whichever face she wears. The pictures are stills of each face, cut
// from Tavus's preview image (public/ivys/<id>.jpg round, public/ivys/card/<id>.jpg for the cards).
export type IvyId = 'ivy' | 'olivia' | 'anna' | 'raj' | 'benjamin'
export type IvyOption = { id: IvyId; name: string; face: string; words: RegExp }
export const IVYS: IvyOption[] = [
  { id: 'ivy', name: 'Ivy', face: 'r6aee61efd1c', words: /\bivy\b|\bfirst\b|\bone\b/ },
  { id: 'olivia', name: 'Olivia', face: 'rc2146c13e81', words: /\bolivia\b|\bsecond\b|\btwo\b/ },
  { id: 'anna', name: 'Anna', face: 'r6ae5b6efc9d', words: /\banna\b|\bthird\b|\bthree\b/ },
  { id: 'raj', name: 'Raj', face: 'ra066ab28864', words: /\braj\b|\bfourth\b|\bfour\b/ },
  { id: 'benjamin', name: 'Benjamin', face: 'r1a4e22fa0d9', words: /\bbenjamin\b|\bben\b|\bfifth\b|\bfive\b/ },
]
// Whether this version offers the choice.
export const PICK_IVY = KIND === 'coding4'

const KEY = 'ivy-face'
// The face chosen in this browser, or the first.
export function readIvy(): IvyOption {
  try {
    const kept = window.localStorage.getItem(KEY)
    return IVYS.find((v) => v.id === kept) ?? IVYS[0]
  } catch {
    return IVYS[0]
  }
}
export function keepIvy(id: IvyId) {
  try {
    window.localStorage.setItem(KEY, id)
  } catch {
    // A private window may refuse storage; the choice still holds for this page.
  }
}

// Double-click to change (v322, UX-1356 item 4): a double click on Ivy, or on the candidate's avatar, asks the session
// to open the matching picker. A small store, so the picture that is double-clicked need not know the session.
export type Change = 'ivy' | 'you' | null
let asked: Change = null
const subs = new Set<() => void>()
export const askChange = (c: Change) => ((asked = c), subs.forEach((f) => f()))
export const onChange = (f: () => void) => (subs.add(f), () => void subs.delete(f))
export const changeAsked = () => asked
