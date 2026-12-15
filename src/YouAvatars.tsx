import type { ReactNode } from 'react'

// The avatars a candidate can choose for themselves on the opening call (v267, Aswin: "the avatar should ask the
// candidate to choose an avatar for themselves from the given options and show cards of different avatars in the
// push pane"; Mani on 1 Dec: "they can even select avatar"). Six drawn characters, flat and friendly, each in a soft
// disc; with the camera on, a seventh, first: their own picture, stylised (Intro.tsx `stylise`). Drawn here, in
// code: nothing downloaded. `words` are what the candidate may say to pick one.
// v300 (Aswin: "add closeup of these characters in candidate avatar list"): nine 3D figures Aswin supplied, as face
// close-ups (`public/avatars/<id>.png`, cropped from his pictures), each with a name to say. They take the place of
// the drawn animals in the list; the animals' art stays below, unused.
export type FigureId = 'theo' | 'zuri' | 'lila' | 'nori' | 'blaze' | 'luna' | 'daisy' | 'finn' | 'kai'
export type AvatarId = 'photo' | 'fox' | 'panda' | 'owl' | 'cat' | 'robot' | 'astronaut' | FigureId
export type AvatarOption = { id: AvatarId; name: string; words: RegExp }
// `said` (v302, Aswin: "build 2", Ivy reacts to the pick in one line): what Ivy says to the choice, about the
// figure's look, so the pick feels heard.
const FIGURES: { id: FigureId; name: string; said: string }[] = [
  { id: 'theo', name: 'Theo', said: 'Those glasses mean business.' },
  { id: 'zuri', name: 'Zuri', said: 'Headphones on, focus mode.' },
  { id: 'lila', name: 'Lila', said: 'Love the beret.' },
  { id: 'nori', name: 'Nori', said: 'Fresh and ready to go.' },
  { id: 'blaze', name: 'Blaze', said: 'Star glasses, bold choice.' },
  { id: 'luna', name: 'Luna', said: 'Calm and steady. I like it.' },
  { id: 'daisy', name: 'Daisy', said: 'That flower crown is a lovely touch.' },
  { id: 'finn', name: 'Finn', said: "Goggles on, let's build." },
  { id: 'kai', name: 'Kai', said: 'Cool and collected.' },
]
// Ivy's line when the candidate has chosen: the name, then her word on it.
export const pickedLine = (id: AvatarId) => {
  const f = FIGURES.find((x) => x.id === id)
  return f ? `[laughs softly] ${f.name} it is! ${f.said}` : '[laughs softly] There you are! That is you for today.'
}
export const PICKED_LINES = FIGURES.map((f) => pickedLine(f.id))
const isFigure = (id: AvatarId): id is FigureId => FIGURES.some((f) => f.id === id)
// v301 (Aswin: "you drawn not required"): only the nine; the candidate's own picture, drawn, is no longer offered.
export const AVATARS: AvatarOption[] = FIGURES.map((f) => ({ id: f.id, name: f.name, words: new RegExp(`\\b${f.id}\\b`) }))
const ORDINALS = ['first|one|1', 'second|two|2', 'third|three|3', 'fourth|four|4', 'fifth|five|5', 'sixth|six|6', 'seventh|seven|7', 'eighth|eight|8', 'ninth|nine|9', 'tenth|ten|10']
// Which of the shown options a spoken or typed answer names: by its name, or by its place ("the second one").
export function avatarFrom(said: string, shown: AvatarOption[]): AvatarOption | null {
  const t = said.toLowerCase()
  const byName = shown.find((a) => a.words.test(t))
  if (byName) return byName
  const i = numberFrom(said, shown.length)
  return i === null ? null : shown[i]
}
// The place said ("three", "number 3", "the second one"), from 0, or null when none of `count` is named.
// v332: the number is the main way now. "One" alone counts only when no other number is said, so "the second one" is
// the second.
export function numberFrom(said: string, count: number): number | null {
  const t = said.toLowerCase()
  const hits = ORDINALS.map((o, k) => (new RegExp(`\\b(${o})\\b`).test(t) ? k : -1)).filter((k) => k >= 0)
  const i = hits.find((k) => k > 0 || !/\bone\b/.test(t) || hits.length === 1) ?? -1
  return i >= 0 && i < count ? i : null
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
  if (isFigure(id)) return <img src={`/avatars/${id}.png`} alt="" draggable={false} className="h-full w-full rounded-full object-cover" />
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
