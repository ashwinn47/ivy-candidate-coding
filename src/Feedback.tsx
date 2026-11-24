import { useState } from 'react'
import { Fa, TsrButton } from './tessera'

// Feedback, at the end of the flow: after the session is over and before the closing page. It follows the
// feedback page of Talview's test taker app: one question answered with a face, then, once a face is picked,
// what went wrong (for a rating of Average or lower) and room for a few words. Skip passes it by.
// The picture is Tessera's own, from the feedback screen in the Illustrations file, without its two people.
export type FeedbackGiven = { rating: number; issues: string[]; text: string }
const FACES: [string, string][] = [
  ['😠', 'Very bad'],
  ['🙁', 'Bad'],
  ['😐', 'Average'],
  ['🙂', 'Good'],
  ['😄', 'Very good'],
]
const ISSUES = ['Internet connectivity', 'Unclear instructions', 'Accessibility issues', 'UI issues', 'Audio/Video responses']

export function Feedback({ onDone }: { onDone: (given: FeedbackGiven | null) => void }) {
  const [rating, setRating] = useState<number | null>(null)
  const [issues, setIssues] = useState<string[]>([])
  const [text, setText] = useState('')
  const flip = (x: string) => setIssues((l) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]))
  return (
    <main data-feedback={rating ?? 'none'} className="flex h-full min-h-screen flex-col bg-[var(--tsr-bg-surface)] p-10 pb-6 text-[var(--tsr-text-primary)] max-[819px]:p-4">
      <div className="flex min-h-0 flex-1 overflow-auto rounded-2xl border border-[var(--tsr-border-subtle)]">
        <section className="flex min-w-0 flex-1 flex-col px-[72px] py-12 max-[819px]:px-5 max-[819px]:py-6">
          <h1 className="flex items-center gap-2 t-h2">
            <Fa name="o-pencil-square" size={24} />
            Feedback
          </h1>
          <p id="feedback-ask" className="mt-3 t-p1 text-[var(--tsr-text-body)]">
            How would you rate your experience with us?
          </p>
          <div role="radiogroup" aria-labelledby="feedback-ask" className="mt-4 flex flex-wrap gap-3">
            {FACES.map(([face, label], i) => (
              <button key={label} type="button" role="radio" aria-checked={rating === i} data-rate={i} onClick={() => setRating(i)} className={`t-focus flex h-[78px] min-w-[76px] flex-col items-center justify-center gap-1 rounded-md border px-2 transition-colors duration-150 ${rating === i ? 'border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-elevated)]' : 'border-[var(--tsr-border-subtle)] hover:bg-[var(--tsr-bg-muted)]'}`}>
                <span aria-hidden className="text-[32px] leading-10">
                  {face}
                </span>
                <span className="t-p3">{label}</span>
              </button>
            ))}
          </div>
          {rating !== null && (
            <div className="fade-in mt-8 flex max-w-[480px] flex-col">
              {rating <= 2 && (
                <>
                  <p id="feedback-issues" className="t-p1">
                    Did you face any issues of the following?
                  </p>
                  <div role="group" aria-labelledby="feedback-issues" className="mb-8 mt-4 flex flex-wrap gap-3">
                    {ISSUES.map((x) => {
                      const on = issues.includes(x)
                      return (
                        <button key={x} type="button" aria-pressed={on} data-issue={x} onClick={() => flip(x)} className={`t-focus t-l1 flex h-8 items-center gap-1.5 rounded border px-2 transition-colors duration-150 ${on ? 'border-[var(--tsr-interactive-primary)] bg-[var(--tsr-bg-accent-elevated)] text-[var(--tsr-interactive-primary)]' : 'border-[var(--tsr-text-primary)] hover:bg-[var(--tsr-bg-muted)]'}`}>
                          {on && <Fa name="o-check" size={14} />}
                          {x}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
              <label htmlFor="feedback-text" className="t-p2">
                Additional feedback
              </label>
              <textarea id="feedback-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Let us know what we did well & what we can do better :)" className="t-focus t-p2 mt-2 w-full resize-none rounded border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface)] px-2.5 py-2 text-[var(--tsr-text-primary)] placeholder:text-[var(--tsr-text-body)]" />
            </div>
          )}
        </section>
        <section aria-hidden className="flex flex-1 items-center justify-center p-8 max-[1023px]:hidden">
          <img src="/illustrations/feedback.svg" alt="" className="w-full max-w-[420px]" />
        </section>
      </div>
      <div className="flex shrink-0 justify-end gap-3 pt-4">
        <TsrButton data-act="feedback-skip" onClick={() => onDone(null)}>
          Skip
        </TsrButton>
        <TsrButton type="primary" data-act="feedback-submit" disabled={rating === null} title={rating === null ? 'Pick a rating to submit' : undefined} onClick={() => rating !== null && onDone({ rating, issues: rating <= 2 ? issues : [], text: text.trim() })}>
          Submit
        </TsrButton>
      </div>
    </main>
  )
}
