import type { ReactNode } from 'react'
import { LOOK } from './kind'

// The avatars a candidate can choose for themselves on the opening call (v267, Aswin: "the avatar should ask the
// candidate to choose an avatar for themselves from the given options and show cards of different avatars in the
// push pane"; Mani on 1 Dec: "they can even select avatar"). Six drawn characters, flat and friendly, each in a soft
// disc; with the camera on, a seventh, first: their own picture, stylised (Intro.tsx `stylise`). Drawn here, in
// code: nothing downloaded. `words` are what the candidate may say to pick one.
export type AvatarId = 'photo' | 'fox' | 'panda' | 'owl' | 'cat' | 'robot' | 'astronaut' | AnimeId
// `voice` and `hello` (v296, the anime version): the ElevenLabs stock voice the character speaks in, and the one
// line it says when it is picked.
export type AvatarOption = { id: AvatarId; name: string; words: RegExp; voice?: string; hello?: string }
// The anime version's characters (v296, Aswin: "go with 2", original anime-style characters): eight of our own,
// each with a name, a look and a voice. Drawn here in code, in the same disc as the others.
export type AnimeId = 'kaito' | 'ren' | 'sora' | 'daichi' | 'aiko' | 'mei' | 'yuna' | 'hana'
const ANIME: AvatarOption[] = [
  { id: 'kaito', name: 'Kaito', words: /\bkaito\b/, voice: 'TX3LPaxmHKxFdv7VOQHJ', hello: "[cheerful] Hey, I'm Kaito! Let's build something good." },
  { id: 'ren', name: 'Ren', words: /\bren\b/, voice: 'bIHbv24MWmeRgasZH58o', hello: "[excited] Ren here! I've got your back." },
  { id: 'sora', name: 'Sora', words: /\bsora\b/, voice: 'iP95p4xoKVk53GoZ742B', hello: "[relaxed] Sora. Calm head, clean code." },
  { id: 'daichi', name: 'Daichi', words: /\bdaichi\b/, voice: 'IKne3meq5aSn9XLyUdCD', hello: "[warmly] I'm Daichi. Steady wins it." },
  { id: 'aiko', name: 'Aiko', words: /\baiko\b/, voice: '9BWtsMINqrJLrRacOk9x', hello: "[cheerful] Aiko, ready when you are!" },
  { id: 'mei', name: 'Mei', words: /\b(mei|may)\b/, voice: 'XB0fDUnXU5powFXDhCwa', hello: "[excited] Hi, I'm Mei! This is going to be fun." },
  { id: 'yuna', name: 'Yuna', words: /\byuna\b/, voice: 'XrExE9yKIg1WjnnlVkGX', hello: "[confident] Yuna. Let's ace this." },
  { id: 'hana', name: 'Hana', words: /\bhana\b/, voice: 'EXAVITQu4vr4xnSDxMaL', hello: "[softly] Hana. Deep breath, you've got this." },
]
const ANIMALS: AvatarOption[] = [
  { id: 'photo', name: 'You, drawn', words: /\b(me|myself|my (photo|picture|face)|photo|picture|drawn|my own)\b/ },
  { id: 'fox', name: 'Fox', words: /\bfox\b/ },
  { id: 'panda', name: 'Panda', words: /\bpanda\b/ },
  { id: 'owl', name: 'Owl', words: /\bowl\b/ },
  { id: 'cat', name: 'Cat', words: /\b(cat|kitty|kitten)\b/ },
  { id: 'robot', name: 'Robot', words: /\brobot\b/ },
  { id: 'astronaut', name: 'Astronaut', words: /\b(astronaut|space)\b/ },
]
const PHOTO: AvatarOption = { id: 'photo', name: 'You, drawn', words: /\b(me|myself|my (photo|picture|face)|photo|picture|drawn|my own)\b/ }
// The cards the candidate chooses from: their own picture first, then the anime characters in the anime version,
// the drawn animals otherwise.
export const AVATARS: AvatarOption[] = LOOK === 'anime' ? [PHOTO, ...ANIME] : [PHOTO, ...ANIMALS.filter((a) => a.id !== 'photo')]
const ORDINALS = ['first|one|1', 'second|two|2', 'third|three|3', 'fourth|four|4', 'fifth|five|5', 'sixth|six|6', 'seventh|seven|7', 'eighth|eight|8', 'ninth|nine|9']
// Which of the shown options a spoken or typed answer names: by its name, or by its place ("the second one").
export function avatarFrom(said: string, shown: AvatarOption[]): AvatarOption | null {
  const t = said.toLowerCase()
  const byName = shown.find((a) => a.words.test(t))
  if (byName) return byName
  const i = ORDINALS.findIndex((o) => new RegExp(`\\b(${o})\\b`).test(t))
  return i >= 0 && i < shown.length ? shown[i] : null
}

const Disc = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
    <circle cx="50" cy="50" r="50" fill={bg} />
    {children}
  </svg>
)
const Eyes = ({ y = 50, dx = 11, r = 4, fill = '#1f2937' }: { y?: number; dx?: number; r?: number; fill?: string }) => (
  <>
    <circle cx={50 - dx} cy={y} r={r} fill={fill} />
    <circle cx={50 + dx} cy={y} r={r} fill={fill} />
    <circle cx={50 - dx + 1.3} cy={y - 1.4} r={r * 0.32} fill="#fff" />
    <circle cx={50 + dx + 1.3} cy={y - 1.4} r={r * 0.32} fill="#fff" />
  </>
)
const Smile = ({ y = 62, w = 6, stroke = '#1f2937' }: { y?: number; w?: number; stroke?: string }) => <path d={`M${50 - w} ${y} Q50 ${y + w * 0.9} ${50 + w} ${y}`} stroke={stroke} strokeWidth="2.4" strokeLinecap="round" fill="none" />

// One avatar's art, for the cards and beside Ivy. `photo` is the stylised picture's address.
export function AvatarArt({ id, photo }: { id: AvatarId; photo?: string | null }) {
  if (id in ANIME_LOOKS) return <AnimeFace look={ANIME_LOOKS[id as AnimeId]} />
  if (id === 'photo') return photo ? <img src={photo} alt="" className="h-full w-full rounded-full object-cover" /> : <Disc bg="#e5e9ff"><Eyes /><Smile /></Disc>
  if (id === 'fox')
    return (
      <Disc bg="#ffedd5">
        <path d="M24 30 L34 58 L18 52 Z M76 30 L66 58 L82 52 Z" fill="#ea580c" />
        <path d="M26 38 L33 55 L23 51 Z M74 38 L67 55 L77 51 Z" fill="#fed7aa" />
        <path d="M22 50 Q50 18 78 50 Q72 80 50 84 Q28 80 22 50 Z" fill="#f97316" />
        <path d="M30 62 Q50 56 70 62 Q64 82 50 84 Q36 82 30 62 Z" fill="#fff7ed" />
        <Eyes y={54} dx={12} r={3.6} />
        <ellipse cx="50" cy="66" rx="4" ry="3" fill="#1f2937" />
        <Smile y={71} w={4} />
      </Disc>
    )
  if (id === 'panda')
    return (
      <Disc bg="#dcfce7">
        <circle cx="28" cy="30" r="10" fill="#1f2937" />
        <circle cx="72" cy="30" r="10" fill="#1f2937" />
        <circle cx="50" cy="54" r="31" fill="#ffffff" />
        <ellipse cx="38" cy="52" rx="8" ry="10" fill="#1f2937" transform="rotate(-18 38 52)" />
        <ellipse cx="62" cy="52" rx="8" ry="10" fill="#1f2937" transform="rotate(18 62 52)" />
        <circle cx="39" cy="51" r="3" fill="#fff" />
        <circle cx="61" cy="51" r="3" fill="#fff" />
        <ellipse cx="50" cy="64" rx="4.5" ry="3" fill="#1f2937" />
        <Smile y={69} w={4} />
      </Disc>
    )
  if (id === 'owl')
    return (
      <Disc bg="#fef3c7">
        <path d="M26 28 L38 38 L28 44 Z M74 28 L62 38 L72 44 Z" fill="#92400e" />
        <ellipse cx="50" cy="58" rx="28" ry="30" fill="#b45309" />
        <ellipse cx="50" cy="66" rx="16" ry="18" fill="#fde68a" />
        <circle cx="39" cy="50" r="10" fill="#fff" stroke="#f59e0b" strokeWidth="3" />
        <circle cx="61" cy="50" r="10" fill="#fff" stroke="#f59e0b" strokeWidth="3" />
        <circle cx="39" cy="50" r="4.5" fill="#1f2937" />
        <circle cx="61" cy="50" r="4.5" fill="#1f2937" />
        <path d="M46 58 L54 58 L50 65 Z" fill="#f59e0b" />
      </Disc>
    )
  if (id === 'cat')
    return (
      <Disc bg="#f3e8ff">
        <path d="M24 26 L40 40 L22 46 Z M76 26 L60 40 L78 46 Z" fill="#6b7280" />
        <path d="M27 32 L36 40 L26 43 Z M73 32 L64 40 L74 43 Z" fill="#fbcfe8" />
        <ellipse cx="50" cy="56" rx="29" ry="26" fill="#9ca3af" />
        <Eyes y={52} dx={11} r={3.8} />
        <path d="M47 61 L53 61 L50 64.5 Z" fill="#f472b6" />
        <path d="M50 64.5 Q46 69 42 67 M50 64.5 Q54 69 58 67" stroke="#1f2937" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M30 60 L18 57 M30 64 L18 65 M70 60 L82 57 M70 64 L82 65" stroke="#4b5563" strokeWidth="1.6" strokeLinecap="round" />
      </Disc>
    )
  if (id === 'robot')
    return (
      <Disc bg="#e0f2fe">
        <line x1="50" y1="18" x2="50" y2="28" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="16" r="4" fill="#f43f5e" />
        <rect x="24" y="28" width="52" height="46" rx="12" fill="#94a3b8" />
        <rect x="30" y="36" width="40" height="24" rx="8" fill="#1e293b" />
        <circle cx="41" cy="48" r="4" fill="#38bdf8" />
        <circle cx="59" cy="48" r="4" fill="#38bdf8" />
        <rect x="40" y="65" width="20" height="4" rx="2" fill="#475569" />
        <rect x="18" y="44" width="6" height="14" rx="3" fill="#64748b" />
        <rect x="76" y="44" width="6" height="14" rx="3" fill="#64748b" />
      </Disc>
    )
  return (
    <Disc bg="#e0e7ff">
      <circle cx="50" cy="52" r="32" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="26" y="34" width="48" height="34" rx="17" fill="#1e3a8a" />
      <path d="M34 42 Q40 37 47 39" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Eyes y={52} dx={10} r={3.4} fill="#e0e7ff" />
      <Smile y={59} w={5} stroke="#e0e7ff" />
      <rect x="44" y="82" width="12" height="5" rx="2.5" fill="#f43f5e" />
    </Disc>
  )
}

// The anime characters, drawn from shared parts: a face, big glossy eyes with a highlight, a small nose and mouth,
// hair behind and in front of the face, and a collar. Each has its own hair, colours and one thing of its own.
type AnimeLook = {
  bg: string
  skin: string
  hair: string
  shade: string
  eye: string
  shirt: string
  back: 'short' | 'long' | 'pony' | 'low'
  front: 'swept' | 'wavy' | 'messy' | 'bob' | 'straight' | 'hood'
  mouth: 'smile' | 'grin' | 'calm'
  extra?: 'glasses' | 'freckles' | 'plaster' | 'star' | 'braid' | 'scrunchie' | 'headphones'
}
const ANIME_LOOKS: Record<AnimeId, AnimeLook> = {
  kaito: { bg: '#d9f2ee', skin: '#f6d8c4', hair: '#2f6f73', shade: '#1f4d50', eye: '#2b7a78', shirt: '#334155', back: 'short', front: 'wavy', mouth: 'calm', extra: 'glasses' },
  ren: { bg: '#fde7d4', skin: '#f3cfb3', hair: '#8a4b2a', shade: '#5e321b', eye: '#7c4a1e', shirt: '#0f766e', back: 'short', front: 'messy', mouth: 'grin', extra: 'freckles' },
  sora: { bg: '#dbeafe', skin: '#f5dccb', hair: '#7fb3e0', shade: '#5a8fc0', eye: '#3b6fb0', shirt: '#94a3b8', back: 'short', front: 'hood', mouth: 'calm' },
  daichi: { bg: '#e7e5e4', skin: '#d9a982', hair: '#3b2a20', shade: '#24180f', eye: '#4a3326', shirt: '#7c2d12', back: 'low', front: 'swept', mouth: 'smile', extra: 'plaster' },
  aiko: { bg: '#ede9fe', skin: '#f7dccb', hair: '#a78bfa', shade: '#7c5fd6', eye: '#6d4fd0', shirt: '#be185d', back: 'long', front: 'straight', mouth: 'smile', extra: 'braid' },
  mei: { bg: '#fce7f3', skin: '#f6d6c2', hair: '#f29cb8', shade: '#d4708f', eye: '#c2416b', shirt: '#1e3a8a', back: 'short', front: 'bob', mouth: 'grin', extra: 'star' },
  yuna: { bg: '#e0e7ff', skin: '#efc9ad', hair: '#25335c', shade: '#151f3d', eye: '#3c4f8f', shirt: '#b45309', back: 'pony', front: 'swept', mouth: 'smile', extra: 'scrunchie' },
  hana: { bg: '#dcfce7', skin: '#f7ddd0', hair: '#8fd8c0', shade: '#5fb39a', eye: '#1f8a6c', shirt: '#475569', back: 'long', front: 'straight', mouth: 'calm', extra: 'headphones' },
}

function AnimeFace({ look: l }: { look: AnimeLook }) {
  const eye = (cx: number) => (
    <g>
      <ellipse cx={cx} cy={54} rx={5.2} ry={6.6} fill="#fff" />
      <ellipse cx={cx} cy={55} rx={4.2} ry={5.6} fill={l.eye} />
      <ellipse cx={cx} cy={56.5} rx={2.4} ry={3.2} fill="#111827" opacity={0.85} />
      <circle cx={cx - 1.6} cy={52.4} r={1.5} fill="#fff" />
      <circle cx={cx + 1.4} cy={57.8} r={0.7} fill="#fff" opacity={0.9} />
      <path d={`M${cx - 5.8} ${49.6} Q${cx} ${46.2} ${cx + 5.8} ${49.2}`} stroke="#1f2937" strokeWidth={1.7} strokeLinecap="round" fill="none" />
    </g>
  )
  const mouth = l.mouth === 'grin' ? <path d="M45.5 67 Q50 72.5 54.5 67 Z" fill="#7f1d1d" /> : l.mouth === 'smile' ? <path d="M46 67.5 Q50 70.5 54 67.5" stroke="#7f1d1d" strokeWidth={1.4} strokeLinecap="round" fill="none" /> : <path d="M47.5 68 L52.5 68" stroke="#7f1d1d" strokeWidth={1.3} strokeLinecap="round" />
  const back =
    l.back === 'long' ? <path d="M24 46 Q22 86 30 100 L70 100 Q78 86 76 46 Q74 20 50 19 Q26 20 24 46 Z" fill={l.shade} />
    : l.back === 'pony' ? <><path d="M66 30 Q86 34 82 62 Q80 74 74 80 Q76 62 70 48 Z" fill={l.shade} /><path d="M27 48 Q26 22 50 20 Q74 22 73 48 Z" fill={l.shade} /></>
    : l.back === 'low' ? <><path d="M27 50 Q26 22 50 20 Q74 22 73 50 Z" fill={l.shade} /><path d="M58 74 Q64 86 60 96 Q54 88 54 76 Z" fill={l.shade} /></>
    : <path d="M27 52 Q25 22 50 20 Q75 22 73 52 Z" fill={l.shade} />
  const front =
    l.front === 'wavy' ? <path d="M27 50 Q28 24 50 22 Q72 24 73 50 Q68 40 62 44 Q58 36 50 40 Q42 35 38 43 Q32 39 27 50 Z" fill={l.hair} />
    : l.front === 'messy' ? <path d="M26 50 Q24 26 44 21 Q60 17 72 30 Q76 40 74 52 L70 42 L66 48 L62 38 L56 46 L52 36 L46 45 L41 37 L36 46 L32 40 Z" fill={l.hair} />
    : l.front === 'bob' ? <path d="M25 60 Q22 24 50 21 Q78 24 75 60 Q72 52 70 46 Q60 38 50 40 Q40 38 30 46 Q28 52 25 60 Z" fill={l.hair} />
    : l.front === 'straight' ? <path d="M27 54 Q25 23 50 21 Q75 23 73 54 L70 44 L64 46 L60 40 L50 43 L40 40 L36 46 L30 44 Z" fill={l.hair} />
    : l.front === 'hood' ? <><path d="M20 70 Q16 18 50 14 Q84 18 80 70 Q74 52 72 44 Q62 30 50 31 Q38 30 28 44 Q26 52 20 70 Z" fill={l.shirt} /><path d="M30 46 Q32 32 50 32 Q68 32 70 46 Q62 40 56 43 Q50 38 44 43 Q38 40 30 46 Z" fill={l.hair} /></>
    : <path d="M27 50 Q26 23 50 21 Q74 23 73 50 Q70 36 58 34 Q46 33 36 40 Q30 44 27 50 Z" fill={l.hair} />
  const x = l.extra
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
      <defs>
        <clipPath id={`disc-${l.bg.slice(1)}`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#disc-${l.bg.slice(1)})`}>
        <circle cx="50" cy="50" r="50" fill={l.bg} />
        {back}
        {x === 'braid' && <path d="M30 60 Q24 76 30 96" stroke={l.hair} strokeWidth={7} strokeLinecap="round" strokeDasharray="5 2" fill="none" />}
        {/* neck and collar */}
        <path d="M43 72 L57 72 L58 84 L42 84 Z" fill={l.skin} />
        <path d="M18 100 Q22 82 42 80 L50 88 L58 80 Q78 82 82 100 Z" fill={l.shirt} />
        {/* face */}
        <path d="M29 48 Q29 72 50 77 Q71 72 71 48 Q71 30 50 29 Q29 30 29 48 Z" fill={l.skin} />
        <ellipse cx="36.5" cy="63" rx="3.4" ry="1.8" fill="#f9a8a8" opacity={0.55} />
        <ellipse cx="63.5" cy="63" rx="3.4" ry="1.8" fill="#f9a8a8" opacity={0.55} />
        {eye(40)}
        {eye(60)}
        <path d="M50 59.5 L49 62" stroke="#c9967a" strokeWidth={1} strokeLinecap="round" />
        {mouth}
        {front}
        {x === 'glasses' && (
          <g stroke="#1f2937" strokeWidth={1.3} fill="none">
            <circle cx="40" cy="55" r="7.5" />
            <circle cx="60" cy="55" r="7.5" />
            <path d="M47.5 55 L52.5 55" />
          </g>
        )}
        {x === 'freckles' && <g fill="#b7704a" opacity={0.7}>{[[35, 61], [38, 63], [41, 61.5], [59, 61.5], [62, 63], [65, 61]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={0.8} />)}</g>}
        {x === 'plaster' && <g><rect x="60" y="61" width="9" height="4" rx="1.2" fill="#f5e0c8" stroke="#d6b48f" strokeWidth={0.6} transform="rotate(-18 64.5 63)" /></g>}
        {x === 'star' && <path d="M66 34 L67.6 37.4 L71.3 37.8 L68.5 40.2 L69.3 43.8 L66 41.9 L62.7 43.8 L63.5 40.2 L60.7 37.8 L64.4 37.4 Z" fill="#facc15" />}
        {x === 'scrunchie' && <circle cx="69" cy="33" r="4" fill="#facc15" />}
        {x === 'headphones' && (
          <g>
            <path d="M24 52 Q24 16 50 16 Q76 16 76 52" stroke="#334155" strokeWidth={3} fill="none" />
            <rect x="19" y="47" width="9" height="14" rx="4" fill="#334155" />
            <rect x="72" y="47" width="9" height="14" rx="4" fill="#334155" />
          </g>
        )}
      </g>
    </svg>
  )
}
