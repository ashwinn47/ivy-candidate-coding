import { CANDIDATE } from './task'

// The candidate's name in what they said (v248, Mani on 1 Dec: "they don't say the name, you have to keep insisting
// ... welcome Aswin ... if the name doesn't match, you have to flag it, that's the identity layer").
// "My name is Ashwin", "I'm Ashwin", "this is Ashwin", or a short reply that is only a name ("Ashwin Nair",
// "yes, Ashwin"). Words that are not names ("yes", "I can hear you") give nothing.
const NOT = new Set(
  'yes yeah yep yup no nope hi hello hey i im my name names is it its this that the a an ok okay sure can cant hear you me and so um uh er well thanks thank good fine great loud clear clearly now here there just am are what whats ready all set loud perfectly hmm oh right'.split(' '),
)
const bare = (w: string) => w.toLowerCase().replace(/['’]/g, '')
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()

export function nameIn(said: string): string | null {
  const t = said.replace(/[^\p{L}\s'’-]/gu, ' ').replace(/\s+/g, ' ').trim()
  const m = /\b(?:my name is|my name's|my name’s|name is|i am|i'm|i’m|im|this is|it's|it’s|call me)\s+([\p{L}'’-]+)/iu.exec(t)
  if (m && !NOT.has(bare(m[1]))) return cap(m[1])
  const words = t.split(' ').filter(Boolean)
  const rest = words.filter((w) => !NOT.has(bare(w)))
  if (words.length <= 4 && rest.length >= 1 && rest.length <= 2) return cap(rest[0])
  return null
}

// Whether a heard name is the invited one. Speech to text spells names its own way ("Aswin" for "Ashwin"), so a
// difference of up to two letters still counts as the same name.
export function sameName(a: string, b: string): boolean {
  const x = bare(a)
  const y = bare(b)
  if (x === y) return true
  const d: number[][] = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)])
  for (let j = 1; j <= y.length; j++) d[0][j] = j
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
  return d[x.length][y.length] <= 2
}

// An answer that stops mid-sentence ("so I would first look at the, um"): Ivy asks them to go on.
export const trailsOff = (said: string) => /\b(and|so|but|because|then|or|like|um+|uh+|er|the|a|an|to|with|of|which|that|if)\s*[.,…]*\s*$/i.test(said.trim())

// The name as the candidate said it (v249: "pronounce the name as the candidate says it"). Once heard, Ivy uses
// that spelling in her lines from then on, in her voice and in the words on screen, so the voice reads it the way
// speech to text took it down from them ("Aswin" where the invite says "Ashwin"). Before that, and if nothing was
// heard, the invite's first name. Lines that name the invite on purpose (a name that does not match it) are said
// before the heard name is set.
let heard = ''
export const setHeardName = (n: string) => void (heard = n)
export const callName = () => heard || CANDIDATE.first
export const named = (text: string) => (heard && heard !== CANDIDATE.first ? text.replace(new RegExp(`\\b${CANDIDATE.first}\\b`, 'g'), heard) : text)
