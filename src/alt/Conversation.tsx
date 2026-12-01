import { useRef, useState, type ReactNode } from 'react'
import { AltShell, type Ctl } from './AltShell'
import { answerFrom, wordsIn } from './answers'
import { Spoken } from '../Ivy'
import { TsrButton } from '../tessera'
import { IvyOrb, useOrbSize } from './IvyOrb'
import { TwoLines } from './TwoLines'
import { plain } from '../speech'
import { TurnStatus, turnOf } from './TurnStatus'
import { nameIn, sameName, setHeardName } from '../names'
import { CANDIDATE, COMPANY } from '../task'
import { track } from '../analytics'

// Version 1: a conversation with Ivy alone (UX-1344's audio interview). Since v215 the room is the Figma design
// "Audio Bi-directional" (V8 Interview Rooms, two-colour orb): under the top bar, one white stage (its corner
// ornaments taken out in v220), a title that counts down the questions, the orb (orange while Ivy speaks, blue
// while she listens, green at the end; drawn by orb-ui since v217, see IvyOrb) and one line under it: what she
// says, or what she hears. No chat: the candidate only talks, and no walkthrough (v219). Five questions, each
// with a follow-up built on what they said (v225); a short answer gets "could you say a little more".
// What Ivy reacts to in an answer (v225: "Ivy reacts to answers"): per question, things the candidate may bring
// up, each with a follow-up built on it (`$` is the words they used) and a short reply to the answer. The first
// one found in the answer is used; with none, she picks up a phrase of theirs ("You said you used the timeline in
// the browser tools. Tell me a little more about that."); with neither, the question's own follow-up. No model behind it: rules on the words, so it stays quick and predictable.
type React = { match: RegExp; follow: string; ack: string }
type Question = { ask: string; follow: string; demo: string; demoFollow: string; reacts: React[] }
const QUESTIONS: Question[] = [
  {
    ask: 'Tell me about a front-end project you are proud of. What did you build, and what was your part in it?',
    follow: 'If you built it again tomorrow, what would you do differently?',
    demo: 'I built the checkout for a bookshop. I owned the cart and the payment form, and moved it from class components to hooks.',
    demoFollow: 'The validation. I checked the same fields in two places, so I would write it once and share it.',
    reacts: [
      { match: /\b(checkout|cart|payment form|payments?)\b/, follow: 'A $ is a good one to own. What was the hardest part of it to get right?', ack: 'Getting that right takes care. Thank you.' },
      { match: /\b(hooks|class components|refactor(ing)?|migrat\w*)\b/, follow: 'Moving to $ is a big change. How did you keep things working while you did it?', ack: 'That is a careful way to change a live app.' },
      { match: /\b(tests?|testing)\b/, follow: 'You brought up $. What did your tests catch that you would have missed?', ack: 'Thank you, that is a good example.' },
      { match: /\b(design system|components? library|storybook)\b/, follow: 'A $ is shared by many people. How did you decide what went into it?', ack: 'Thank you, that is clear.' },
    ],
  },
  {
    ask: 'How do you decide whether a piece of state belongs in a component, or should move up, or into a store?',
    follow: 'Can you think of a time you put state in the wrong place? What happened?',
    demo: 'If only one component reads it, it stays there. If siblings need it, I lift it to the parent. A store is for things many screens share, like the signed in user.',
    demoFollow: 'I kept a filter in a store once, and every list re-rendered when it changed. Moving it into the page fixed it.',
    reacts: [
      { match: /\b((redux|zustand|mobx) store|redux|zustand|context|stores?)\b/, follow: 'You mentioned a $. When has one been more trouble than it was worth?', ack: 'That is a fair rule of thumb.' },
      { match: /\b(lift(ed|ing)?|parent|siblings?)\b/, follow: 'Lifting state to the $ makes sense. How do you stop it from growing too large?', ack: 'That keeps things simple. Thank you.' },
      { match: /\b(url|query string|server data|cache)\b/, follow: 'Where does $ fit in that: does it go in the same place?', ack: 'Thank you, that is clear.' },
    ],
  },
  {
    ask: 'A page in your app has become slow. Walk me through how you find out why.',
    follow: 'Which tool would you open first, and what would you look for in it?',
    demo: 'I would first see whether it is slow to load or slow to use. Then I record a performance profile and look at what runs on each interaction.',
    demoFollow: 'The React profiler, to see which components re-render and how long each render takes.',
    reacts: [
      { match: /\b(profiler?|profile|performance tab)\b/, follow: 'Say the $ shows one component taking most of the time. What would you try first?', ack: 'Measuring first is the right instinct.' },
      { match: /\b(re-?renders?|memo|usememo|usecallback)\b/, follow: 'You mentioned $. How do you tell one that matters from one that does not?', ack: 'Thank you, that is a good distinction.' },
      { match: /\b(network|bundle|lighthouse|slow to load)\b/, follow: 'If it is $, what would you look at first?', ack: 'Thank you, that is clear.' },
    ],
  },
  {
    ask: 'How do you make sure what you build works for people using a keyboard or a screen reader?',
    follow: 'What is one thing you check on every screen before you call it done?',
    demo: 'I use real buttons and links, label every field, and keep the focus visible. Then I go through the page with only the keyboard.',
    demoFollow: 'That I can reach and use everything with the Tab key, in an order that makes sense.',
    reacts: [
      { match: /\b(screen readers?|voiceover|nvda|jaws|aria)\b/, follow: 'Which $ do you test with, and what does it catch that the keyboard does not?', ack: 'Thank you, that is thorough.' },
      { match: /\b(only the keyboard|keyboard|tab key)\b/, follow: 'Going through with $ is a good habit. What usually breaks when you do?', ack: 'That catches a lot. Thank you.' },
      { match: /\b(labels?|focus|contrast)\b/, follow: 'You mentioned $. How do you keep it right as the page changes?', ack: 'Thank you, that is clear.' },
    ],
  },
  {
    ask: 'Tell me about a time you disagreed with a designer or a product manager. How did it end?',
    follow: 'What did you take away from it?',
    demo: 'A designer wanted an animation on every row of a long table. I showed her a slow phone recording, and we kept it for the first screen only.',
    demoFollow: 'That showing the problem works better than arguing about it.',
    reacts: [
      { match: /\b(recording|showed|prototype|data|numbers)\b/, follow: 'Bringing a $ instead of an opinion is a good move. Did it change how the two of you worked after that?', ack: 'That is a good way to settle it.' },
      { match: /\b(compromise|middle|agreed)\b/, follow: 'What did each side give up to get there?', ack: 'Thank you, that is honest.' },
      { match: /\b(designer|product manager|manager)\b/, follow: 'How did the $ take it in the end?', ack: 'Thank you for sharing that.' },
    ],
  },
]
// The words in an answer she reacts to, for the question in hand: lit up as the candidate says them.
const caughtIn = (q: Question | undefined) => (q ? new RegExp(q.reacts.map((r) => r.match.source).join('|'), 'gi') : null)
// Her follow-up to an answer: built on the first thing found in it, or on a phrase of theirs, or the question's own.
function reactTo(q: Question, said: string): { follow: string; ack: string | null } {
  // Matched without regard to case, echoed in the candidate's own ("a Zustand store").
  for (const r of q.reacts) {
    const m = new RegExp(r.match.source, 'i').exec(said)
    if (m) return { follow: r.follow.replace('$', m[0]), ack: r.ack }
  }
  // A phrase of theirs: what they did, to the end of the clause or "and", at most eight words, whole words only.
  const p = /\bi (built|made|worked on|wrote|used|led|designed|fixed|moved|added|owned|showed|kept|chose|tried|started)\b([^.,;!?]*)/i.exec(said)
  const words = p ? p[2].split(/\s+and\s+|\s+but\s+|\s+so\s+/i)[0].trim().split(/\s+/).slice(0, 8).join(' ') : ''
  if (p && words.split(' ').length >= 2) return { follow: `You said you ${p[1].toLowerCase()} ${words}. Tell me a little more about that.`, ack: null }
  return { follow: q.follow, ack: null }
}
// v251: said warmly (a cue for the voice, never shown).
const ACKS = ['Thank you.', 'Got it, thank you!', 'Oh, that helps, thank you.', 'Thank you, that is clear.', 'Nice, thank you for that.']
const MORE = 'Could you say a little more about that?'

export function ConversationSession() {
  const [at, setAt] = useState(-1)
  const [asked, setAsked] = useState('')
  const [over, setOver] = useState(false)
  const [checking, setChecking] = useState(false)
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
    current.current = plain(text)
    setAsked(plain(text))
    await ctl.ivy.say(text)
    return ctl.ivy.listen(demo)
  }
  const run = async (ctl: Ctl) => {
    const { ivy } = ctl
    // No set-up and no walkthrough (v219, v247): the set-up is taken as done, so one quick check that the two
    // can hear each other, and she goes straight to the start.
    setChecking(true)
    // v248 (Mani on 1 Dec): she asks for the name, keeps asking until she has it, welcomes them by it, and flags
    // a name that is not the invited one (the identity layer).
    await ivy.say('[warmly] Hello, I am Ivy! A quick check before we start: can you hear me? Tell me your name.')
    let said = await ivy.listen(`Yes, I can hear you. I am ${CANDIDATE.first}.`)
    if (/\b(no|not|can'?t|cannot|barely)\b/i.test(said) && !nameIn(said)) {
      await ivy.say('Check that your sound is on and turned up. Then tell me your name.')
      said = await ivy.listen(CANDIDATE.first)
    }
    let name = nameIn(said)
    for (let i = 0; !name && i < 2 && ivy.alive.current; i++) {
      await ivy.say(i === 0 ? 'I can hear you, but I did not catch your name. What is your name?' : 'Please say your first name.')
      name = nameIn(await ivy.listen(CANDIDATE.first))
    }
    if (!name) {
      track('Name Not Given', { kind: 'conversation' })
      await ivy.say(`I still did not catch it, so I will go by the name on your invite, ${CANDIDATE.first}.`)
    } else if (sameName(name, CANDIDATE.first)) {
      // v249: in the name as they said it, and so for the rest of the interview.
      setHeardName(name)
      await ivy.say(`[warmly] Welcome, ${name}! I can hear you clearly.`)
    } else {
      track('Name Mismatch', { kind: 'conversation' })
      ivy.add('event', `Name given: ${name}. Invited: ${CANDIDATE.name}. Flagged for review.`, 'warn')
      await ivy.say(`Thank you, ${name}. This invite is for ${CANDIDATE.first}, so I will note that for the reviewer.`)
      setHeardName(name)
    }
    setChecking(false)
    await ctl.begin(`This is your interview with ${COMPANY}, for the front-end developer role: five questions, answered out loud. It begins now; the timer and the recording have started.`)
    for (let i = 0; i < QUESTIONS.length && ivy.alive.current; i++) {
      const q = QUESTIONS[i]
      setAt(i)
      track('Question Asked', { kind: 'conversation', n: i + 1 })
      let a = await ask(ctl, q.ask, q.demo)
      if (wordsIn(a) < 8) a += ' ' + (await ask(ctl, MORE, q.demo))
      const r = reactTo(q, a)
      track('Ivy Reacted', { kind: 'conversation', n: i + 1, to: r.ack ? 'topic' : r.follow === q.follow ? 'none' : 'phrase' })
      await ask(ctl, `[curious] ${r.follow}`, q.demoFollow)
      await ivy.say(`[warmly] ${r.ack ?? ACKS[i % ACKS.length]}`)
    }
    setAt(QUESTIONS.length)
    current.current = ''
    setAsked('')
    await ivy.say(`[cheerfully] That was the last question, ${CANDIDATE.first}! Thank you for your time. Press Finish when you are ready, and the ${COMPANY} team will be in touch.`)
    setOver(true)
  }

  // The orb: the set-up's size and place (v224), so the set-up runs into the room with only the words changing:
  // the title at the top, the orb under it (380 on a window 800 high or more, 100 below that; v227, v229), then the
  // line, always two lines high (TwoLines), and Finish's room kept before it comes. Nothing is centred on what it
  // holds, so the orb never moves (v224), and nothing scrolls (v222).
  const roomRef = useRef<HTMLDivElement>(null)
  const orbPx = useOrbSize(roomRef, 736)
  // The title counts down, as in the Figma frames.
  const left = QUESTIONS.length - 1 - at
  const title = over || at >= QUESTIONS.length ? 'All set! Thank you' : checking ? 'A quick check before we start' : at < 0 || left > 2 ? 'We have a few questions for you. It will be short' : left === 0 ? 'Final question' : `${left} more to go`

  return (
    <AltShell
      chat={false}
      setup={false}
      answer={answer}
      run={run}
      step={at < 0 ? 'Opening' : at >= QUESTIONS.length ? 'Closing' : `Question ${at + 1} of ${QUESTIONS.length}`}
      main={(ctl) => {
        const { ivy } = ctl
        const lastIvy = [...ivy.lines].reverse().find((l) => l.who === 'ivy')?.text ?? ''
        // Whose turn it is: the orb's colour.
        // Blue exactly while she waits for the candidate's answer, orange while she speaks (v228).
        const orb = over && !ivy.saying ? 'done' : ivy.saying ? 'ivy' : ivy.waitingFor || ivy.held ? 'you' : 'ivy'
        // While the candidate answers, the words she picks up are lit (text primary), and the orb nods as each new
        // word comes in (v225: "live answer feedback").
        const line = ivy.voice ? <span className="caret">{lit(ivy.voice, caughtIn(QUESTIONS[at]))}</span> : ivy.saying ? <Spoken text={ivy.saying} upto={ivy.caption.length} /> : ivy.waitingFor && asked ? asked : lastIvy
        return (
          <div ref={roomRef} data-conv data-orb={orb} className="relative flex h-full flex-col items-center overflow-hidden bg-[var(--tsr-bg-surface)] px-5 pb-[clamp(0.5rem,2vh,1rem)] pt-[clamp(0.5rem,3vh,2rem)]">
            <div className="relative flex w-full max-w-[960px] flex-col items-center text-center">
              <h1 data-conv-title className="t-h1 text-[var(--tsr-text-primary)]">
                {title}
              </h1>
              <div className="flex w-full flex-col items-center">
                <div data-conv-orb className="flex shrink-0 items-center justify-center py-[clamp(0.25rem,2vh,1rem)]">
                  <IvyOrb turn={orb} speaking={!!ivy.saying} size={orbPx} nod={wordsIn(ivy.voice)} />
                </div>
                {/* Whose turn it is, in words (v248, Mani: "show some statuses ... waiting on your input"). */}
                <TurnStatus turn={over ? null : turnOf(ivy)} className="mb-[clamp(0.25rem,1.5vh,0.75rem)]" />
                <TwoLines data-conv-line lh={45} className="t-n1 w-full max-w-[900px] text-[var(--tsr-text-tertiary)]">
                  {line}
                </TwoLines>
              </div>
              <div className="mt-[clamp(0.5rem,2.5vh,1.5rem)] flex h-9 items-center">
                {over && (
                  <TsrButton type="primary" data-act="finish" onClick={ctl.finish}>
                    Finish
                  </TsrButton>
                )}
              </div>
            </div>
          </div>
        )
      }}
    />
  )
}

// The candidate's words with the ones Ivy picks up in the primary text colour.
function lit(text: string, re: RegExp | null) {
  if (!re) return text
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index))
    out.push(
      <span key={m.index} data-caught className="text-[var(--tsr-text-primary)]">
        {m[0]}
      </span>,
    )
    last = m.index! + m[0].length
  }
  out.push(text.slice(last))
  return out
}

