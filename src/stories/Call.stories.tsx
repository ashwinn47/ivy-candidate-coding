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
// The call-out folded (v138): the picture is put away, the chat has the room, and a line says the camera is on.
export const Folded = at('Call-out folded: "Your camera is on"', 5, { wait: 1200, click: '[data-act="callout-fold"] button' })
// Typed chat (v132). A how-to question: Ivy answers, and its help page opens.
export const TypedHowTo = at('Typed: a how-to question opens its help page', 5, { wait: 1200, into: '#chat-text', type: 'how do I run the tests?{Enter}' })
// Asking for the fix: she does not give it.
export const TypedNoFix = at('Typed: asking for the answer', 8, { wait: 1200, into: '#chat-text', type: 'I am stuck, what is the answer?{Enter}' })
// Her closing questions can be answered in writing.
export const TypedAnswer = at('Typed: answering Ivy in writing', 12, { click: '[data-listening]', within: 30000 }, { into: '#chat-text', type: 'Three changes in App.jsx: search, favorites and sorting.{Enter}' })
// While she waits and the microphone is muted, the call-out says so.
export const MutedWhileListening = at('Muted while Ivy listens: the call-out says so', 12, { click: '[data-listening]', within: 30000 }, { click: '[title="Mute"]' })
