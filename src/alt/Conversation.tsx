import { useRef, useState } from 'react'
import { AltShell, type Ctl } from './AltShell'
import { answerFrom, wordsIn } from './answers'
import { Spoken } from '../Ivy'
import { TsrButton } from '../tessera'
import orbIvy from './room/orb-ivy.svg'
import orbYou from './room/orb-you.svg'
import orbDone from './room/orb-done.svg'
import ornBl from './room/orn-bl.svg'
import ornTr from './room/orn-tr.svg'
import ornBr from './room/orn-br.svg'
import ornTl1 from './room/orn-tl1.svg'
import ornTl2 from './room/orn-tl2.svg'
import ornTl3 from './room/orn-tl3.png'
import { CANDIDATE, COMPANY } from '../task'
import { track } from '../analytics'

// Version 1: a conversation with Ivy alone (UX-1344's audio interview). Since v215 the room is the Figma design
// "Audio Bi-directional" (V8 Interview Rooms, two-colour orb): under the top bar, one white stage with the corner
// ornaments, a title that counts down the questions, the orb (orange while Ivy speaks, blue
// while she listens, green at the end) and one line under it: what she
// says, or what she hears. No chat: the candidate only talks. Five questions, each
// with a follow-up; a short answer gets "could you say a little more".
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
    [
      {
        match: /how many (questions|more)|questions (left|are there)|how far/,
        say: () => `There are five questions in all. We are on question ${Math.max(1, at + 1)}.`,
      },
    ],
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
      { sel: '[data-conv-orb]', say: 'When this circle is orange, I am speaking. When it turns blue, I am listening to you.' },
      { sel: '[data-conv-line]', say: 'What I say, and what I hear you say, is written here.' },
      { sel: '[data-conv-title]', say: 'This shows how many questions are left. Your microphone stays on, so just answer out loud once I have finished speaking.' },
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

  // The title counts down, as in the Figma frames.
  const left = QUESTIONS.length - 1 - at
  const title = over || at >= QUESTIONS.length ? 'All set! Thank you' : at < 0 || left > 2 ? 'We have a few questions for you. It will be short' : left === 0 ? 'Final question' : `${left} more to go`

  return (
    <AltShell
      chat={false}
      answer={answer}
      run={run}
      step={at < 0 ? 'Opening' : at >= QUESTIONS.length ? 'Closing' : `Question ${at + 1} of ${QUESTIONS.length}`}
      main={(ctl) => {
        const { ivy } = ctl
        const lastIvy = [...ivy.lines].reverse().find((l) => l.who === 'ivy')?.text ?? ''
        // Whose turn it is: the orb's colour.
        const orb = over && !ivy.saying ? 'done' : ivy.saying || !ivy.hearing ? 'ivy' : 'you'
        const line = ivy.voice ? <span className="caret">{ivy.voice}</span> : ivy.saying ? <Spoken text={ivy.saying} upto={ivy.caption.length} /> : ivy.waitingFor && asked ? asked : lastIvy
        return (
          <div data-conv data-orb={orb} className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-[var(--tsr-bg-surface)] px-10 py-8">
            {/* The corner ornaments, where the Figma frame has them. */}
            <span aria-hidden className="pointer-events-none absolute inset-0">
              <img src={ornBl} alt="" width={197} height={282} className="absolute -bottom-[111px] -left-[110px] rotate-180" />
              <img src={ornTr} alt="" width={295} height={293} className="absolute -right-[115px] -top-[110px] opacity-80" />
              <img src={ornBr} alt="" width={306} height={221} className="absolute -bottom-[66px] -right-[66px]" />
              <img src={ornTl1} alt="" width={50} height={50} className="absolute -top-[86px] left-[58px] -scale-x-100 opacity-80" />
              <img src={ornTl2} alt="" width={126} height={126} className="absolute -left-[116px] -top-[40px] -scale-x-100 opacity-80" />
              <img src={ornTl3} alt="" width={70} height={70} className="absolute left-[17px] top-[102px] -scale-x-100 opacity-80" />
            </span>
            <div className="relative flex w-full max-w-[960px] flex-col items-center gap-6 text-center">
              <h1 data-conv-title className="t-h1 text-[var(--tsr-text-primary)]">
                {title}
              </h1>
              <div className="flex w-full flex-col items-center p-6">
                <div data-conv-orb className="relative size-[min(500px,46vh)] shrink-0">
                  {(
                    [
                      ['ivy', orbIvy],
                      ['you', orbYou],
                      ['done', orbDone],
                    ] as const
                  ).map(([k, src]) => (
                    <img key={k} src={src} alt="" aria-hidden className={`absolute inset-0 size-full transition-opacity duration-300 ${orb === k ? 'opacity-100' : 'opacity-0'}`} />
                  ))}
                  <span className="sr-only">{orb === 'ivy' ? 'Ivy is speaking' : orb === 'you' ? 'Ivy is listening' : 'Done'}</span>
                </div>
                <p data-conv-line aria-live="polite" className="t-n1 min-h-[45px] max-w-[900px] text-[var(--tsr-text-tertiary)]">
                  {line}
                </p>
              </div>
              {over && (
                <TsrButton type="primary" data-act="finish" onClick={ctl.finish}>
                  Finish
                </TsrButton>
              )}
            </div>
          </div>
        )
      }}
    />
  )
}
