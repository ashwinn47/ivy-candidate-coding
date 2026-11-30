import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Setup, type SetupControl } from '../Setup'
import { SessionBar, SelfView, SelfCard, VideoTile, LeaveButton, useSelfPinned } from '../RealTime'
import { SelfVideo } from '../SelfVideo'
import { TimeLeft } from '../TimeLeft'
import { ChatHeader, ChatInput, ChatLine, ChatNote, ChatTyping } from '../Chat'
import { IvyMark, Spoken, YouOrb } from '../Ivy'
import { Fa, TsrButton, TsrModal } from '../tessera'
import { Feedback } from '../Feedback'
import { IvyPointer, Spotlight, type IvyAt } from '../Session'
import { KindSwitch } from '../KindSwitch'
import { KIND, META, PRESENTER_OPEN } from '../kind'
import { CANDIDATE, COMPANY } from '../task'
import { setMuted, setPaused, stopSpeaking, wait } from '../speech'
import { track } from '../analytics'
import { LIVE } from '../mode'
import { useIvy, type IvyVoice } from './useIvy'

// The shell the versions beside coding share (UX-1341: one layout family for every kind of section). The same
// way in as the coding session (the landing page, then Ivy's set-up of sound, microphone and camera), and then
// the same room: the top bar (company logo, the timer once the assessment has started, the candidate's picture
// with its red recording mark, Leave), the workspace of the version in the middle, a panel of the task on the
// left if the version has one, and Ivy's chat on the right, open to the end. Ivy shows the room first (the
// walkthrough, with Previous and Next in the bottom corner), then announces that the assessment begins; the
// timer and the recording start with her line (v198). The end is the feedback page and then the close.
export type Stop = { sel: string; say: string }
export type Ctl = {
  ivy: IvyVoice
  // Ivy shows these parts of the room one by one, her pointer on each and a ring round it.
  walk: (stops: Stop[]) => Promise<void>
  // The assessment starts: the timer, the recording and Leave, with her announcement.
  begin: (line: string) => Promise<void>
  // Ivy points at something while she says a line.
  point: (sel: string | null) => void
  // The end: feedback, then the close.
  finish: () => void
  started: boolean
}

// `remark`: see useIvy. `onNext`: the version's own part for the presenter's Next (drawing on the board for the
// candidate, filling the sheet); true when it has done something. `chat` false: no chat column (the conversation
// version, v215: Ivy's stage takes the whole width, and the candidate only talks).
export function AltShell({ answer, remark, onNext, main, side, run, step, chat = true }: { answer: (q: string) => string; remark?: (text: string) => boolean; onNext?: () => boolean; main: (ctl: Ctl) => ReactNode; side?: (ctl: Ctl) => ReactNode; run: (ctl: Ctl) => Promise<void>; step: string; chat?: boolean }) {
  const [stage, setStage] = useState<'setup' | 'room' | 'feedback' | 'done'>('setup')
  const [camId, setCamId] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [started, setStarted] = useState(false)
  const startedAt = useRef(0)
  const [elapsed, setElapsed] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [spot, setSpot] = useState<string | null>(null)
  const [pointer, setPointer] = useState<IvyAt | null>(null)
  const [walkAt, setWalkAt] = useState(-1)
  const move = useRef<0 | 1 | -1>(0)
  const pinned = useSelfPinned()
  const ivy = useIvy({ answer, remark, listening: stage === 'room' })

  // The camera the candidate picked in the set-up, for their picture in the bar.
  useEffect(() => {
    if (stage !== 'room') return
    let s: MediaStream | null = null
    let on = true
    navigator.mediaDevices
      ?.getUserMedia({ video: camId ? { deviceId: { exact: camId } } : true })
      .then((m) => (on ? ((s = m), setStream(m)) : m.getTracks().forEach((t) => t.stop())))
      .catch(() => setStream(null))
    return () => ((on = false), s?.getTracks().forEach((t) => t.stop()))
  }, [stage, camId])
  useEffect(() => {
    if (!started) return
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000)
    return () => window.clearInterval(id)
  }, [started])

  const walk = async (stops: Stop[]) => {
    let i = 0
    while (i < stops.length && ivy.alive.current) {
      setWalkAt(i)
      setSpot(stops[i].sel)
      setPointer({ sel: stops[i].sel, ms: 650 })
      move.current = 0
      await ivy.say(stops[i].say)
      if (!move.current) await wait(450)
      const m = move.current as 0 | 1 | -1
      i = m === -1 ? Math.max(0, i - 1) : i + 1
    }
    setWalkAt(-1)
    setSpot(null)
    setPointer(null)
  }
  const walkMove = (m: 1 | -1) => {
    move.current = m
    track('Walkthrough Moved', { how: m === 1 ? 'next' : 'back', kind: KIND })
    stopSpeaking()
  }
  const begin = async (line: string) => {
    startedAt.current = Date.now()
    setStarted(true)
    track('Assessment Started', { kind: KIND })
    await ivy.say(line)
  }
  const point = (sel: string | null) => (setSpot(sel), setPointer(sel ? { sel, ms: 650, edge: true } : null))
  const finish = () => (stopSpeaking(), setStage('feedback'))
  const ctl: Ctl = { ivy, walk, begin, point, finish, started }

  // The version's own script, once the candidate is in the room.
  const ran = useRef(false)
  useEffect(() => {
    if (stage !== 'room' || ran.current) return
    ran.current = true
    void run(ctl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  // The presenter's strip (v): the version dropdown, Ivy's sound, pause, and Next for the candidate's part.
  const [bar, setBar] = useState(PRESENTER_OPEN)
  const [muted, setMutedState] = useState(false)
  const [paused, setPausedState] = useState(false)
  const setupCtl = useRef<SetupControl | null>(null)
  const next = () => (stage === 'setup' ? setupCtl.current?.next() : walkAt >= 0 ? walkMove(1) : ivy.waitingFor || ivy.saying || !onNext?.() ? ivy.skip() : undefined)
  const nextRef = useRef(next)
  nextRef.current = next
  useEffect(() => {
    if (LIVE) return
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable || !!el.closest('.excalidraw'))
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'v') setBar((v) => !v)
      if (e.key === 'n') nextRef.current()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => () => (setPaused(false), setMuted(false)), [])
  const barEl = bar && !LIVE && (
    <div data-presenter className="presenter relative z-[60] flex h-11 shrink-0 items-center justify-center gap-1 px-3">
      <span className="absolute left-4 flex items-center gap-3">
        <span className="glass-text t-p3 opacity-60">Presenter</span>
        <KindSwitch />
      </span>
      <button type="button" onClick={() => (setMuted(!muted), setMutedState(!muted))} title={muted ? 'Unmute Ivy' : 'Mute Ivy'} aria-pressed={muted} className={`glass-btn ${muted ? 'is-on' : ''}`}>
        <Fa name={muted ? 'o-speaker-x-mark' : 'o-speaker-wave'} size={16} />
      </button>
      <button type="button" onClick={() => (setPaused(!paused), setPausedState(!paused))} title={paused ? 'Resume' : 'Pause'} aria-pressed={paused} className={`glass-btn ${paused ? 'is-on' : ''}`}>
        <Fa name={paused ? 'o-play' : 'o-pause'} size={16} />
      </button>
      <span className="glass-rule" />
      <span data-presenter-step className="glass-text whitespace-nowrap px-2 t-p3 font-medium">{stage === 'setup' ? 'Set-up' : stage === 'room' ? (walkAt >= 0 ? 'Walkthrough' : step) : 'End'}</span>
      <button type="button" data-act="presenter-next" onClick={next} disabled={stage !== 'setup' && stage !== 'room'} title="Next: say or do the candidate's part (n)" className="glass-btn">
        <Fa name="o-arrow-right" size={16} />
      </button>
    </div>
  )

  if (stage === 'setup')
    return (
      <div className="flex h-full flex-col">
        <div className="relative min-h-0 flex-1">
          <Setup
            control={setupCtl}
            onDone={(id) => {
              setCamId(id)
              track('Setup Finished', { kind: KIND })
              setStage('room')
            }}
          />
        </div>
        {barEl}
      </div>
    )
  if (stage === 'feedback' || stage === 'done')
    return (
      <div className="flex h-full flex-col">
        <SessionBar className="bg-[var(--tsr-bg-surface)]" />
        <div className="min-h-0 flex-1 overflow-auto">
          {stage === 'feedback' ? (
            <Feedback onDone={(given) => (track(given ? 'Feedback Sent' : 'Feedback Skipped', { kind: KIND }), setStage('done'))} />
          ) : (
            <div className="flex min-h-full items-center justify-center bg-[var(--tsr-bg-muted)] p-8">
              <div data-done className="w-full max-w-[520px] rounded-2xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-10 text-center">
                <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tsr-success-surface)] text-[var(--tsr-success-strong)]">
                  <Fa name="o-check" size={26} />
                </span>
                <h1 className="t-h2 mb-1">Session complete</h1>
                <p className="t-p2 text-[var(--tsr-text-body)]">
                  Thanks, {CANDIDATE.first}. Your {META.title.toLowerCase()} is saved for the {COMPANY} team.
                </p>
                <p className="t-p3 mt-4 text-[var(--tsr-text-subtle)]">Time used: {Math.max(1, Math.round(elapsed / 60))} min</p>
              </div>
            </div>
          )}
        </div>
        {barEl}
      </div>
    )

  // The room.
  const picture = (
    <VideoTile on={!!stream} name={CANDIDATE.name} mic="on" initials={CANDIDATE.initials} avatarPx={64} className="aspect-[284/172] w-full">
      <SelfVideo stream={stream} />
    </VideoTile>
  )
  const turns = ivy.lines
  return (
    <div className="flex h-full flex-col">
      <div data-alt={KIND} className="relative flex min-h-0 flex-1 flex-col">
        <SessionBar
          timer={started ? <TimeLeft used={elapsed} total={META.minutes * 60} /> : null}
          media={
            <SelfView
              recording={started}
              pinnable={chat}
              thumb={
                <VideoTile on={!!stream} avatar={<Fa name="o-video-camera-slash" size={16} className="text-[var(--tsr-text-body)]" />} data-spot="self" className="h-9 w-16 rounded-md!">
                  <SelfVideo stream={stream} />
                </VideoTile>
              }
              preview={picture}
            />
          }
          actions={
            started && (
              <span className="leave-in flex">
                <LeaveButton onClick={() => setLeaving(true)} />
              </span>
            )
          }
        />
        <div className="flex min-h-0 flex-1">
          {side && <aside data-alt-side className="flex w-[264px] shrink-0 flex-col border-r border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">{side(ctl)}</aside>}
          <main data-alt-main className="relative min-w-0 flex-1">{main(ctl)}</main>
          {/* Ivy's chat: open from the start of the room to the end (v209); none in the conversation version. */}
          {chat && (
          <aside data-chat="in" className="flex w-[328px] shrink-0 flex-col border-l border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] max-[1000px]:w-[300px]">
            <ChatHeader title="Ivy" icon={<IvyMark size={16} state={ivy.ivy} />} height={45} />
            {pinned && (
              <SelfCard recording={started}>
                {picture}
              </SelfCard>
            )}
            <ChatThread ivy={ivy} turns={turns} />
            <div data-chat-foot className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
              <ChatInput
                onSend={(t) => ivy.send(t, 'typed')}
                placeholder={ivy.replying ? 'Ivy is answering' : ivy.waitingFor ? 'Say it, or type your answer' : ivy.canDictate ? 'Talk to Ivy, or type' : 'Ask Ivy anything'}
                waiting={ivy.replying}
                speaking={!!ivy.saying && !paused}
                hearing={ivy.hearing}
                status={
                  ivy.hearing && (
                    <span data-listening className="flex items-center gap-2 t-p3 text-[var(--tsr-text-body)]">
                      <YouOrb size={16} speaking={!!ivy.voice} />
                      Ivy is listening
                    </span>
                  )
                }
              />
            </div>
          </aside>
          )}
        </div>
        {/* The walkthrough's Previous and Next, in the bottom left corner while Ivy shows the room. */}
        {walkAt >= 0 && (
          <div data-walk={walkAt + 1} data-walk-widget className="fade-in absolute bottom-4 left-4 z-[46] flex items-center gap-1 rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-1.5 shadow-lg">
            <TsrButton type="tertiary-gray" icon="o-chevron-left" data-act="walk-back" disabled={walkAt === 0} onClick={() => walkMove(-1)}>
              Previous
            </TsrButton>
            <TsrButton type="tertiary-gray" iconRight="o-chevron-right" data-act="walk-next" onClick={() => walkMove(1)}>
              Next
            </TsrButton>
          </div>
        )}
        <Spotlight sel={spot} />
        <IvyPointer at={pointer} click={0} />
      </div>
      {barEl}
      {leaving && (
        <TsrModal
          title="Leave the session?"
          onClose={() => setLeaving(false)}
          footer={
            <>
              <TsrButton onClick={() => setLeaving(false)}>Stay</TsrButton>
              <TsrButton type="primary-destructive" data-act="leave" onClick={() => (track('Session Left', { kind: KIND, seconds: elapsed }), setLeaving(false), finish())}>
                Leave
              </TsrButton>
            </>
          }
        >
          <p className="t-p2 text-[var(--tsr-text-body)]">What you have done so far is saved for the {COMPANY} team. Leaving ends the conversation with Ivy.</p>
        </TsrModal>
      )}
    </div>
  )
}

// The thread: her lines and the candidate's, the line she is saying as it fills, the candidate's words as she
// hears them, and her typing dots while an answer is on its way.
function ChatThread({ ivy, turns }: { ivy: IvyVoice; turns: IvyVoice['lines'] }) {
  const end = useRef<HTMLDivElement>(null)
  // In braces: Chrome's scrollIntoView now returns a promise, and an effect must not return one.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [turns.length, ivy.caption, ivy.voice])
  return (
    <div data-thread data-spot="chat" className="min-h-0 flex-1 overflow-auto bg-[var(--tsr-bg-surface)] px-4 pb-8 pt-4">
      {turns.map((l, i) =>
        l.who === 'event' ? (
          <ChatNote key={i} tone={l.tone} t={l.t}>
            {l.text}
          </ChatNote>
        ) : (
          <ChatLine key={i} who={l.who} follows={turns[i - 1]?.who === l.who} t={turns[i + 1]?.who === l.who ? undefined : l.t}>
            {l.who === 'ivy' ? <p>{l.text}</p> : l.text}
          </ChatLine>
        ),
      )}
      {ivy.saying && (
        <ChatLine who="ivy" speaking follows={turns[turns.length - 1]?.who === 'ivy'}>
          <p data-saying>
            <Spoken text={ivy.saying} upto={ivy.caption.length} />
          </p>
        </ChatLine>
      )}
      {ivy.replying && !ivy.saying && <ChatTyping />}
      {ivy.voice && (
        <ChatLine who="you">
          <span className="caret">{ivy.voice}</span>
        </ChatLine>
      )}
      <div ref={end} />
    </div>
  )
}
