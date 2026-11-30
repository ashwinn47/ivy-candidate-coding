
// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// Her mark is an orb (see `IvyMark`), the one mark wherever she is named: the chat header, her own screen,
// beside her subtitle, the landing page. Her line also shows that she is speaking (the word she is on is
// marked); that she is listening is said in words.
export type IvyState = 'speaking' | 'listening' | 'quiet'

// Ivy's mark is an orb. There is no icon. It is a mesh gradient orb, after the generative gradient avatars of
// Outpace Studios (https://avatars.outpacestudios.com/, which Aswin gave to "create orb and animate it"): a
// circle filled with a few soft blobs of saturated colour that run into each other, with a little light at
// its top and shade at its rim so it reads as a sphere. That library draws still pictures on a canvas; this
// one is drawn in the page (a base colour and four blurred blobs, `.ivy-orb` in index.css) so that it can move.
// It is still while nobody is talking. While Ivy speaks, the blobs drift: each goes round its own small circle
// at its own pace, so the colours keep folding into each other and the loop has no seam. When she stops they
// stop where they are. While the candidate speaks it is the same orb in blues, drifting. All are drawn in the
// same box of `size`, so nothing beside the mark moves. With reduced motion it is always still.
// The colours are the ones the orb had before it became a mesh (v180), which Aswin asked to have back ("not
// happy with orb color. use the colors like before"): the pink and blue of the Interview Rooms AI-Orb for Ivy
// (red 400 under blue 400, blue 300, red 300 and red 200), and blue 600 under blue 400, 300, 500 and 50 for the
// candidate. Purple, orange and green, which v185 took from the reference, are gone.
const TONES = {
  ivy: { base: '#F87171', blobs: ['#FECACA', '#93C5FD', '#60A5FA', '#FCA5A5'] },
  you: { base: '#2563EB', blobs: ['#93C5FD', '#60A5FA', '#3B82F6', '#EFF6FF'] },
}
export function IvyMark({ size = 18, state = 'quiet', className = '' }: { size?: number; state?: IvyState | 'hearing'; className?: string }) {
  const tone = state === 'hearing' ? 'you' : 'ivy'
  const moving = state === 'speaking' || state === 'hearing'
  const t = TONES[tone]
  return (
    <span aria-hidden data-ivy-mark={state} data-ivy-orb={tone} data-ivy-moving={moving ? '' : undefined} className={`ivy-orb ${className}`} style={{ width: size, height: size, ['--s' as string]: `${size}px`, ['--base' as string]: t.base }}>
      {t.blobs.map((c, i) => (
        <i key={i} style={{ ['--c' as string]: c }} />
      ))}
    </span>
  )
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

