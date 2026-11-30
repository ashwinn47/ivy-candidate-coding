import { useId } from 'react'
import icSpark from './assets/chat/sparkle.svg'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// Her mark is the Sparkle of the Tessera Chat header (the glyph the chat panel puts before "Alvy"), as drawn
// there, by itself: no disc behind it, no glow and no rings. The one mark is used wherever she is named: the
// chat header, her own screen, beside her subtitle, the landing page. While she speaks, and while the
// candidate does, an orb takes the spark's place (see `IvyMark`). Her line also shows that she is speaking
// (the word she is on is marked); that she is listening is said in words.
// So the mark carries no state of its own to look at; `state` stays on it as data, for checks.
export type IvyState = 'speaking' | 'listening' | 'quiet'

// Ivy's mark, and the orb that takes its place while someone is speaking.
// While Ivy speaks it is the AI-Orb of the Interview Rooms file (Figma `lQ1tIyNmElefY5jsAK3sNt`, node 1724:5133):
// a small sphere whose pink and blue light moves round it. While the candidate speaks it is the same orb in
// blue (Aswin: "create a blue variant of the same orb when candidate is speaking"). Any other time (she listens
// and nobody speaks, she is quiet, or no state is given) it is her spark. All are drawn in the same box of
// `size`, so nothing beside the mark moves.
// The file's component has four variants, AI=1 to 4. They are one drawing with three things changed: the
// direction of its gradient (a quarter turn from one variant to the next) and where its two inner lights sit.
// So the orb is drawn here once, from the file's own values, and those three things are moved without a break:
// the gradient turns a full circle in eight seconds and each light goes round a small path that passes through
// the places the four variants have it. That is the seamless version of stepping through the variants.
// With reduced motion it is the first variant, still.
type OrbTone = { from: string; to: string; warm: string; pale: string }
// Matrix rows for the two inner lights (red, green, blue as 0 to 1).
const AI: OrbTone = { from: '#93C5FD', to: '#F87171', warm: '0.972549 0.443137 0.443137', pale: '0.996078 0.988235 0.909804' }
// The same, in blue: blue 300 to blue 500, with blue 400 and blue 50 for the lights.
const YOU: OrbTone = { from: '#93C5FD', to: '#3B82F6', warm: '0.376471 0.647059 0.980392', pale: '0.937255 0.964706 1' }
const LOOP = '8s'
const PALE_X = '24.0;23.4;21.6;18.7;15.0;10.7;6.0;1.3;-3.0;-6.7;-9.6;-11.4;-12.0;-11.4;-9.6;-6.7;-3.0;1.3;6.0;10.7;15.0;18.7;21.6;23.4;24.0'
const PALE_Y = '10.0;11.0;12.0;12.8;13.5;13.9;14.0;13.9;13.5;12.8;12.0;11.0;10.0;9.0;8.0;7.2;6.5;6.1;6.0;6.1;6.5;7.2;8.0;9.0;10.0'
const WARM_X = '-2.5;-5.1;-7.5;-9.6;-11.2;-12.2;-12.5;-12.2;-11.2;-9.6;-7.5;-5.1;-2.5;0.1;2.5;4.6;6.2;7.2;7.5;7.2;6.2;4.6;2.5;0.1;-2.5'
const WARM_Y = '1.5;1.0;-0.4;-2.6;-5.5;-8.9;-12.5;-16.1;-19.5;-22.4;-24.6;-26.0;-26.5;-26.0;-24.6;-22.4;-19.5;-16.1;-12.5;-8.9;-5.5;-2.6;-0.4;1.0;1.5'
const light = (rgb: string) => {
  const [r, g, b] = rgb.split(' ')
  return `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 1 0`
}
function Orb({ size, tone, state, className }: { size: number; tone: OrbTone; state: string; className: string }) {
  const id = useId().replace(/:/g, '')
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const move = (attributeName: string, values: string) => !still && <animate attributeName={attributeName} values={values} dur={LOOP} repeatCount="indefinite" />
  return (
    <svg aria-hidden data-ivy-mark={state} data-ivy-orb={tone === YOU ? 'you' : 'ivy'} width={size} height={size} viewBox="0 0 100 100" fill="none" className={`shrink-0 overflow-visible ${className}`}>
      <defs>
        <filter id={`f${id}`} x="-25" y="-30" width="150" height="160" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="bg" />
          <feBlend mode="normal" in="SourceGraphic" in2="bg" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feMorphology radius="2" operator="erode" in="SourceAlpha" result="e1" />
          <feOffset dx="10" dy="10">
            {move('dx', PALE_X)}
            {move('dy', PALE_Y)}
          </feOffset>
          <feGaussianBlur stdDeviation="25" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values={light(tone.pale)} />
          <feBlend mode="color-dodge" in2="shape" result="e1" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feMorphology radius="2" operator="erode" in="SourceAlpha" result="e2" />
          <feOffset dx="0" dy="5">
            {move('dx', WARM_X)}
            {move('dy', WARM_Y)}
          </feOffset>
          <feGaussianBlur stdDeviation="25" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values={light(tone.warm)} />
          <feBlend mode="color-dodge" in2="e1" result="e2" />
        </filter>
        <linearGradient id={`g${id}`} x1="78.625" y1="10.25" x2="11.75" y2="81" gradientUnits="userSpaceOnUse">
          <stop stopColor={tone.from} />
          <stop offset="1" stopColor={tone.to} />
          {!still && <animateTransform attributeName="gradientTransform" type="rotate" from="0 50 50" to="-360 50 50" dur={LOOP} repeatCount="indefinite" />}
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#g${id})`} filter={`url(#f${id})`} />
    </svg>
  )
}

export function IvyMark({ size = 18, state = 'quiet', className = '' }: { size?: number; state?: IvyState | 'hearing'; className?: string }) {
  if (state === 'speaking') return <Orb size={size} tone={AI} state={state} className={className} />
  if (state === 'hearing') return <Orb size={size} tone={YOU} state={state} className={className} />
  return <img aria-hidden alt="" data-ivy-mark={state} src={icSpark} width={size} height={size} className={`shrink-0 ${className}`} />
}

// A line of Ivy's while she is saying it: the whole line is there from her first word, so nothing grows or
// jumps. What she has said is at full strength, the word she is on is marked (as a selection would be), and
// what is still to come is quiet, there to be read ahead. `upto` is how far into the line she has got.
export function Spoken({ text, upto }: { text: string; upto: number }) {
  const said = text.slice(0, upto)
  const cut = said.trimEnd().lastIndexOf(' ') + 1
  return (
    <>
      <span data-spoken>{said.slice(0, cut)}</span>
      {said.length > 0 && (
        <span data-speaking-word className="spoken-now">
          {said.slice(cut)}
        </span>
      )}
      <span data-unspoken className="text-[var(--tsr-text-subtle)]">
        {text.slice(upto)}
      </span>
    </>
  )
}

