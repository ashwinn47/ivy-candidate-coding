import { named } from './names'

// Ivy talks like a person, not a script (v250: "I don't want to feel like I'm talking to an agent"). Her lines are
// written out in full ("I am", "Let us", "It is"); as she says them they are contracted the way people speak
// ("I'm", "Let's", "It's"), in her voice and in the words on screen alike. A contraction is only made where a word
// follows, so "as it is." stays as it is. The name, once heard, is the candidate's own (v249).
const PAIRS: [string, string][] = [
  ['i am', "i'm"], ['i will', "i'll"], ['i would', "i'd"], ['let us', "let's"],
  ['it is', "it's"], ['that is', "that's"], ['what is', "what's"], ['there is', "there's"], ['here is', "here's"],
  ['you are', "you're"], ['we are', "we're"], ['they are', "they're"], ['you will', "you'll"], ['we will', "we'll"],
  ['do not', "don't"], ['does not', "doesn't"], ['did not', "didn't"], ['cannot', "can't"], ['can not', "can't"],
  ['is not', "isn't"], ['are not', "aren't"], ['was not', "wasn't"], ['will not', "won't"], ['would not', "wouldn't"],
  ['should not', "shouldn't"], ['could not', "couldn't"], ['have not', "haven't"], ['has not', "hasn't"],
]
const RULES = PAIRS.map(([full, short]) => ({ re: new RegExp(`\\b${full.replace(' ', '\\s+')}\\b(?=\\s+[A-Za-z])`, 'gi'), short }))
// "I have" only before a past participle ("I've seen"), not "I have your CV".
const I_HAVE = /\bI have\b(?=\s+(been|seen|shown|got|heard|noted|saved|read|set|made|put|asked)\b)/g

export function natural(text: string): string {
  let out = text
  for (const { re, short } of RULES) out = out.replace(re, (m) => (m[0] === m[0].toUpperCase() ? short[0].toUpperCase() + short.slice(1) : short).replace(/^i'/, "I'"))
  return out.replace(I_HAVE, "I've")
}
// What Ivy actually says for a written line.
export const spoken = (text: string) => natural(named(text))
