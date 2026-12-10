import type { Meta, StoryObj } from '@storybook/react-vite'
import { Screen, act, type Step } from './desk'

// The chat and the call beside the workspace, in the states a session reaches. Each story opens the real session
// and presses the control that leads to the state, so it stays live from there.
const meta = { title: 'Candidate app/Chat and call', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const at = (name: string, from: number, ...steps: Step[]): Story => ({ name, render: () => <Screen from={from} />, ...(steps.length ? { play: act(...steps) } : {}) })

export const Listening = at('Ivy is listening', 2, { wait: 9000 })
export const Muted = at('The candidate is muted', 2, { click: '[title="Mute"]' })
export const CameraOff = at('Camera off, Ivy asks for it', 5, { click: '[title="Turn the camera off"]' }, { wait: 7000 })
export const Settings = at('Settings: devices', 5, { click: '[title="Settings"]' })
export const ChatHidden = at('Chat hidden: Leave stays at the top right', 5, { click: '[title="Show or hide the chat with Ivy"]' })
export const PresenterBar = at("Presenter's strip, under the app (press v)", 5, { wait: 1500, key: 'v' })
// The candidate's own picture, pressed out of the top bar: kept in the corner as a tile of its own (v147).
// Pointing at the small picture in the bar shows it large under the bar; that needs a real pointer.
export const SelfPinned = at('Your camera, kept in the corner with its controls', 5, { wait: 1200, click: '[data-act="self-view"]' })
export const SelfPinnedBack = at('Your camera, put back in the bar', 5, { wait: 1200, click: '[data-act="self-view"]' }, { wait: 900, click: '[data-act="self-unpin"] button' })
// Asked where something is, Ivy points at it and rings it while she says where (v151).
export const WhereTerminal = at('Asked where the terminal is: Ivy points at it', 5, { wait: 1200, into: '#chat-text', type: 'where is the terminal?{Enter}' })
export const WhereRun = at('Asked where to run the tests: Ivy points at the button', 5, { wait: 1200, into: '#chat-text', type: 'where do I run the tests?{Enter}' })
// Typed chat (v132). A how-to question: Ivy answers, and its help page opens.
export const TypedHowTo = at('Typed: a how-to question opens its help page', 5, { wait: 1200, into: '#chat-text', type: 'how do I run the tests?{Enter}' })
// Asking for the fix: she does not give it.
export const TypedNoFix = at('Typed: asking for the answer', 8, { wait: 1200, into: '#chat-text', type: 'I am stuck, what is the answer?{Enter}' })
// Her closing questions can be answered in writing.
export const TypedAnswer = at('Typed: answering Ivy in writing', 12, { click: '[data-listening]', within: 30000 }, { into: '#chat-text', type: 'Three changes in App.jsx: search, favorites and sorting.{Enter}' })
// While she waits and the microphone is muted, the call-out says so.
export const MutedWhileListening = at('Muted while Ivy listens: the top bar says so', 12, { click: '[data-listening]', within: 30000 }, { click: '[title="Mute"]' })
