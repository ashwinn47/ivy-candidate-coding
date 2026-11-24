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
export const HandRaised = at('Hand raised', 5, { click: '[title="Raise your hand"]' })
export const CameraOff = at('Camera off, Ivy asks for it', 5, { click: '[title="Turn the camera off"]' }, { wait: 7000 })
export const Steps = at('Progress: the steps open', 8, { click: '[title="Show the steps"]' })
export const StepOpen = at('Progress: a ticket open', 8, { click: '[title="Show the steps"]' }, { click: '[data-spot="tasks"] ol li:nth-child(4) button' })
export const Settings = at('Settings: devices', 5, { click: '[title="Settings"]' })
export const ChatHidden = at('Chat hidden', 5, { click: '[title="Show or hide the chat with Ivy"]' })
export const PresenterBar = at("Presenter's bar (press v)", 5, { wait: 1500, key: 'v' })
