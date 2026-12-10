import { useCallback, useEffect, useRef, useState } from 'react'
import { plain, speak, stopSpeaking, wait } from '../speech'
import { dictationSupported, useDictation, useVoiceEnd } from '../dictation'
import { isQuestion } from '../Chat'
import type { IvyState } from '../Ivy'
import { track } from '../analytics'
import { trailsOff } from '../names'
import { spoken } from '../natural'

// Ivy's voice and ears for the versions beside coding (conversation, whiteboard, spreadsheet). The same rules
// as in the coding session:
// - She speaks each line aloud, with the words filling in as she says them, and the line goes into the chat.
// - The microphone is always on (v208): she hears the candidate whenever she is not speaking or answering. Two
//   seconds of quiet after the words send them. Typing does the same.
// - What is said or typed is an answer when she is waiting for one, a question any other time (or when it asks
//   something while she waits). A question is answered at once if she is quiet, the moment her line ends if
//   not (v201); she is never cut short.
// - From a question to the end of her answer nothing more can be asked (v202).
// Her lines go one after another through one queue, so an answer to a question and the next line of the script
// never talk over each other.
// `voice`: the candidate said it aloud (v273): the thread shows that they did, not the words as heard.
export type Line = { who: 'ivy' | 'you' | 'event'; text: string; t: string; tone?: 'ok' | 'warn'; voice?: boolean }
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

// `remark`: what a version does with something said that is neither an answer she waits for nor a question (on
// the whiteboard or the spreadsheet, thinking aloud while working, or "I am done"). It returns true when it has
// dealt with it; she then says nothing. Without it, such a remark gets an answer like a question.
export function useIvy({ answer, listening, remark }: { answer: (q: string) => string; listening: boolean; remark?: (text: string) => boolean }) {
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => ((alive.current = false), stopSpeaking())
  }, [])
  const [lines, setLines] = useState<Line[]>([])
  const [ivy, setIvy] = useState<IvyState>('quiet')
  const [saying, setSaying] = useState('')
  const [caption, setCaption] = useState('')
  const [voice, setVoice] = useState('')
  const [replying, setReplying] = useState(false)
  const awaiting = useRef<((text: string) => void) | null>(null)
  const [waitingFor, setWaitingFor] = useState(false)
  // Cut short and listening for what the candidate has to say (v248): their turn, as when she waits for an answer.
  const [held, setHeld] = useState(false)
  const demoAnswer = useRef('')
  const queue = useRef<Promise<void>>(Promise.resolve())
  const answerRef = useRef(answer)
  answerRef.current = answer
  const remarkRef = useRef(remark)
  remarkRef.current = remark

  const add = useCallback((who: Line['who'], text: string, tone?: Line['tone'], voice?: boolean) => setLines((l) => [...l, { who, text, t: clock(), tone, ...(voice ? { voice } : {}) }]), [])

  // What the candidate has said (or typed) so far, counted; and their words as they come, for the waits below.
  const sent = useRef(0)
  const voiceRef = useRef('')
  // Her last line before she waits: said again when the candidate stays quiet (v248).
  const lastSaid = useRef('')
  const sayNow = async (line: string): Promise<void> => {
    if (!alive.current) return
    // As she says it (the name as heard, contracted, any cues for the voice), and as it is shown (no cues).
    const voiced = spoken(line)
    const text = plain(voiced)
    setIvy('speaking')
    setSaying(text)
    setCaption('')
    let upto = 0
    const how = await speak(voiced, (u) => ((upto = u), alive.current && setCaption(text.slice(0, u))))
    if (!alive.current) return
    // Cut short by the candidate (v248): the part she said goes into the chat, and she listens. If what they say
    // comes to nothing (a cough, a word to someone else) within six seconds, she says the line again.
    if (how === 'cut') {
      // What she said of it; "…" where she stopped mid-sentence.
      const part = text.slice(0, upto).trim()
      if (part) add('ivy', /[.?!]$/.test(part) ? part : `${part}…`)
      setSaying('')
      setCaption('')
      setIvy('listening')
      track('Ivy Cut Short', { words: text.slice(0, upto).split(/\s+/).length })
      const before = sent.current
      const t0 = Date.now()
      setHeld(true)
      while (alive.current && sent.current === before && (voiceRef.current || Date.now() - t0 < 6000)) await wait(150)
      setHeld(false)
      if (alive.current && sent.current === before) return sayNow(line)
      return
    }
    lastSaid.current = text
    add('ivy', text)
    setSaying('')
    setCaption('')
    setIvy(awaiting.current ? 'listening' : 'quiet')
  }
  // A line of the script, in the queue after anything she is saying or answering.
  const say = useCallback((text: string) => (queue.current = queue.current.then(() => sayNow(text))), [])

  // She waits for an answer. `demo` is what the presenter's Next sends for the candidate.
  const listen = useCallback((demo = '') => {
    demoAnswer.current = demo
    asked.current = lastSaid.current
    nudges.current = 0
    partial.current = ''
    return new Promise<string>((resolve) => {
      if (!alive.current) return
      awaiting.current = (text) => {
        awaiting.current = null
        setWaitingFor(false)
        resolve(text)
      }
      setWaitingFor(true)
      // She listens once her line is said.
      void queue.current.then(() => alive.current && awaiting.current && setIvy('listening'))
    })
  }, [])

  // The question she waits on, the nudges given for this wait, and an answer begun but not finished.
  const asked = useRef('')
  const nudges = useRef(0)
  const partial = useRef('')
  // What the candidate says or types.
  const send = useCallback((text: string, how: 'typed' | 'voice') => {
    const t = text.trim()
    if (!t || !alive.current) return
    sent.current++
    add('you', t, undefined, how === 'voice')
    if (awaiting.current && !asksIvy(t)) {
      // An answer that stops mid-sentence (v248: "incomplete responses"): she asks them to go on, once, and takes
      // the two parts as one answer.
      if (how === 'voice' && trailsOff(t) && !partial.current) {
        partial.current = t
        track('Answer Trailed Off')
        void say('Go on.')
        return
      }
      const whole = partial.current ? `${partial.current} ${t}` : t
      partial.current = ''
      track(how === 'voice' ? 'Answered By Voice' : 'Answered By Typing', { words: whole.split(/\s+/).length })
      return awaiting.current(whole)
    }
    if (!awaiting.current && !isQuestion(t) && remarkRef.current?.(t)) return
    track(how === 'voice' ? 'Question Asked By Voice' : 'Question Typed', { words: t.split(/\s+/).length })
    setReplying(true)
    queue.current = queue.current.then(() => sayNow(answerRef.current(t))).then(() => {
      if (!alive.current) return
      setReplying(false)
      if (awaiting.current) setIvy('listening')
    })
  }, [add])

  // Hearing: the microphone is on, and she is neither speaking nor answering.
  const canDictate = dictationSupported()
  const hearing = listening && !saying && !replying
  const timer = useRef(0)
  useDictation(hearing && canDictate, (final, interim) => {
    const words = [final, interim].filter(Boolean).join(' ')
    voiceRef.current = words
    setVoice(words)
    window.clearTimeout(timer.current)
    if (words) timer.current = window.setTimeout(() => (setVoice(''), send(words, 'voice')), 2000)
  })
  // Without speech to text she can only tell an answer was given.
  useVoiceEnd(hearing && !canDictate && waitingFor, () => awaiting.current?.('Answered by voice.'))
  useEffect(() => {
    if (!hearing) (window.clearTimeout(timer.current), setVoice(''), (voiceRef.current = ''))
  }, [hearing])
  useEffect(() => {
    if (!voice) voiceRef.current = ''
  }, [voice])

  // Silence (v248, Mani: "all the edge cases ... he didn't talk"): waiting with nothing heard for 12 seconds, she
  // says she is listening; 15 seconds more, she asks the question again. Twice at most per question; anything the
  // candidate says starts the count again.
  useEffect(() => {
    if (!waitingFor || saying || replying || voice || nudges.current >= 2) return
    const n = nudges.current
    const t = window.setTimeout(() => {
      if (!awaiting.current) return
      nudges.current = n + 1
      track('Silence Nudge', { n: n + 1 })
      void say(n === 0 || !asked.current ? 'Take your time. I am listening.' : `Let me ask again. ${asked.current}`)
    }, n === 0 ? 12000 : 15000)
    return () => window.clearTimeout(t)
  }, [waitingFor, saying, replying, voice, say])

  // The presenter's Next: the answer she waits for is given for the candidate, or the line she is on is cut.
  const skip = useCallback(() => {
    if (awaiting.current) return ((partial.current = ''), send(demoAnswer.current || 'Let us move on.', 'typed'))
    stopSpeaking()
  }, [send])

  return { lines, add, ivy, saying, caption, voice, replying, waitingFor, held, hearing, say, listen, send, skip, alive, wait, canDictate }
}
export type IvyVoice = ReturnType<typeof useIvy>

// While she waits for an answer, what is said is the answer unless it plainly asks her something (v225). Speech
// comes with no question mark, and answers often start with a question word ("When everything went into one
// store..."), so the start of a sentence is not enough: a question mark, "can you" and the like, or asking for
// the question again, the time, or a skip.
export const asksIvy = (text: string) =>
  /\?\s*$/.test(text) ||
  /^(can|could|would|will) you\b/i.test(text.trim()) ||
  /\b(repeat (that|the question|it)|say (that|it) again|what was the question|the question again|how much time|how long (do|have) i|time (is )?left|minutes left|can i skip|skip (this|the question)|take a break)\b/i.test(text)

