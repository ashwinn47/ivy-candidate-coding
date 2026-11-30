import { useRef, useState } from 'react'
import { AltShell, type Ctl } from './AltShell'
import { answerFrom, wordsIn } from './answers'
import { IvyMark, Spoken, YouOrb } from '../Ivy'
import { TsrButton } from '../tessera'
import { CANDIDATE, COMPANY } from '../task'
import { track } from '../analytics'

// Version 1: a conversation with Ivy alone (UX-1344's audio interview, in the coding UI's layout family). No
// workspace: the middle of the room is Ivy's own stage, with the question she is on in large type, how far along
// the interview is, and what she hears the candidate say. Five questions, each with a follow-up; a short answer
// gets "could you say a little more". The candidate answers out loud (the microphone is always on), or types in
// the chat.
const QUESTIONS = [
  {
    ask: 'Tell me about a front-end project you are proud of. What did you build, and what was your part in it?',
    follow: 'If you built it again tomorrow, what would you do differently?',
    demo: 'I built the checkout for a bookshop. I owned the cart and the payment form, and moved it from class components to hooks.',
    demoFollow: 'I would write the form validation once and share it, instead of checking twice in two places.',
  },
  {
    ask: 'How do you decide whether a piece of state belongs in a component, or should move up, or into a store?',
    follow: 'Can you think of a time you put state in the wrong place? What happened?',
    demo: 'If only one component reads it, it stays there. If siblings need it, I lift it to the parent. A store is for things many screens share, like the signed in user.',
    demoFollow: 'I kept a filter in a store once, and every list re-rendered when it changed. Moving it into the page fixed it.',
  },
  {
    ask: 'A page in your app has become slow. Walk me through how you find out why.',
    follow: 'Which tool would you open first, and what would you look for in it?',
    demo: 'I would first see whether it is slow to load or slow to use. Then I record a performance profile and look at what runs on each interaction.',
    demoFollow: 'The React profiler, to see which components re-render and how long each render takes.',
  },
  {
    ask: 'How do you make sure what you build works for people using a keyboard or a screen reader?',
    follow: 'What is one thing you check on every screen before you call it done?',
    demo: 'I use real buttons and links, label every field, and keep the focus visible. Then I go through the page with only the keyboard.',
    demoFollow: 'That I can reach and use everything with the Tab key, in an order that makes sense.',
  },
  {
    ask: 'Tell me about a time you disagreed with a designer or a product manager. How did it end?',
    follow: 'What did you take away from it?',
    demo: 'A designer wanted an animation on every row of a long table. I showed her a slow phone recording, and we kept it for the first screen only.',
    demoFollow: 'That showing the problem works better than arguing about it.',
  },
]
const ACKS = ['Thank you.', 'Got it, thank you.', 'That helps, thank you.', 'Thank you, that is clear.', 'Thank you for that.']
const MORE = 'Could you say a little more about that?'

export function ConversationSession() {
  const [at, setAt] = useState(-1)
  const [asked, setAsked] = useState('')
  const [over, setOver] = useState(false)
  const current = useRef('')
  const answer = answerFrom(
    [{ match: /how many (questions|more)|questions (left|are there)|how far/, say: () => `There are five questions in all. We are on question ${Math.max(1, at + 1)}.` }],
    () => current.current,
  )
  const ask = async (ctl: Ctl, text: string, demo: string) => {
    current.current = text
    setAsked(text)
    await ctl.ivy.say(text)
    return ctl.ivy.listen(demo)
  }
  const run = async (ctl: Ctl) => {
    const { ivy } = ctl
    await ivy.say(`Hello ${CANDIDATE.first}. This is your interview with ${COMPANY}, for the front-end developer role. It is a conversation: I ask you five questions, and you answer out loud, in your own words.`)
    await ctl.walk([
      { sel: '[data-conv-question]', say: 'Each question shows here, in large type, while you answer it.' },
      { sel: '[data-conv-progress]', say: 'This shows how far along we are. There are five questions, and I may ask a follow-up to each.' },
      { sel: '[data-thread]', say: 'Everything we say is written in the chat, so you can read a question again.' },
      { sel: '[data-chat-foot]', say: 'Your microphone stays on. Just answer out loud once I have finished speaking. You can also type here.' },
    ])
    await ctl.begin('The interview begins now. The timer and the recording have started. There are no wrong answers; take your time.')
    for (let i = 0; i < QUESTIONS.length && ivy.alive.current; i++) {
      const q = QUESTIONS[i]
      setAt(i)
      track('Question Asked', { kind: 'conversation', n: i + 1 })
      const a = await ask(ctl, q.ask, q.demo)
      if (wordsIn(a) < 8) await ask(ctl, MORE, q.demo)
      await ask(ctl, q.follow, q.demoFollow)
      await ivy.say(ACKS[i % ACKS.length])
    }
    setAt(QUESTIONS.length)
    current.current = ''
    setAsked('')
    await ivy.say(`That was the last question, ${CANDIDATE.first}. Thank you for your time. Press Finish when you are ready, and the ${COMPANY} team will be in touch.`)
    setOver(true)
  }

  return (
    <AltShell
      answer={answer}
      run={run}
      step={at < 0 ? 'Opening' : at >= QUESTIONS.length ? 'Closing' : `Question ${at + 1} of ${QUESTIONS.length}`}
      main={(ctl) => (
        <div data-conv className="flex h-full flex-col items-center justify-center overflow-auto bg-[var(--tsr-bg-surface)] px-10 py-12">
          <div className="flex w-full max-w-[640px] flex-col gap-8">
            {/* How far along: a block per question, and which one this is. */}
            <div data-conv-progress className="flex items-center gap-3">
              <span className="flex flex-1 gap-1" aria-hidden>
                {QUESTIONS.map((_, i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full ${i < at || over ? 'bg-[var(--tsr-interactive-primary)]' : i === at ? 'bg-[var(--tsr-interactive-primary)] opacity-50' : 'bg-[var(--tsr-border-subtle)]'}`} />
                ))}
              </span>
              <span className="t-p3 tabular shrink-0 text-[var(--tsr-text-body)]">
                {over ? 'All questions answered' : at < 0 ? `${QUESTIONS.length} questions` : `Question ${at + 1} of ${QUESTIONS.length}`}
              </span>
            </div>
            <div data-conv-question className="flex min-h-[180px] flex-col gap-4">
              <IvyMark size={40} state={ctl.ivy.ivy} />
              <h2 className="t-h2 text-[var(--tsr-text-primary)]">
                {asked ? (ctl.ivy.saying === asked ? <Spoken text={asked} upto={ctl.ivy.caption.length} /> : asked) : over ? 'Thank you. That was the last question.' : ctl.started ? 'The first question is on its way.' : 'Ivy will ask you five questions.'}
              </h2>
            </div>
            {/* What she hears, as she hears it; or that she is listening. */}
            <div data-conv-you className="flex min-h-12 items-start gap-3">
              {ctl.ivy.voice ? (
                <>
                  <YouOrb size={24} speaking />
                  <p className="t-p1 caret text-[var(--tsr-text-primary)]">{ctl.ivy.voice}</p>
                </>
              ) : ctl.ivy.hearing && ctl.ivy.waitingFor ? (
                <>
                  <YouOrb size={24} />
                  <p className="t-p1 text-[var(--tsr-text-body)]">Ivy is listening. Answer out loud, or type in the chat.</p>
                </>
              ) : null}
            </div>
            {over && (
              <div>
                <TsrButton type="primary" data-act="finish" onClick={ctl.finish}>
                  Finish
                </TsrButton>
              </div>
            )}
          </div>
        </div>
      )}
    />
  )
}
