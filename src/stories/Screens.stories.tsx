import type { Meta, StoryObj } from '@storybook/react-vite'
import { Screen, act } from './desk'
import { Phone } from '../Phone'

// The candidate coding session, screen by screen. Each story opens the real session at one step of its flow, so
// what shows is the app itself and it goes on from there: Ivy speaks (her sound is off), the candidate can act.
// The browser asks for the camera and microphone the first time, as the app does.
const meta = { title: 'Candidate app/Screens', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const at = (from: number, name: string): Story => ({ name, render: () => <Screen from={from} /> })
const press = (selector: string) => act({ click: selector })

export const SetUp = at(0, 'Set-up, guided by Ivy')
export const CallGreeting = at(1, 'Call: Ivy greets')
export const CallQuestion = at(2, 'Call: the first question')
export const ReadmeWalkthrough = at(3, 'README walkthrough')
export const WorkspaceWalkthrough = at(4, 'Workspace walkthrough')
export const TaskStart = at(5, 'Task: the workspace opens')
export const Installed = at(6, 'Task: dependencies installed')
export const AppRunning = at(7, 'Task: the app is running')
export const FirstRun = at(8, 'Task: first test run')
export const TicketOne = at(9, 'Task: ticket 1 fixed')
export const TicketTwo = at(10, 'Task: ticket 2 fixed')
export const TicketThree = at(11, 'Task: all tickets fixed')
export const Wrap = at(12, 'Closing questions')
// The session is over: feedback is asked for first (v109), then the closing page.
export const FeedbackAsked = at(13, 'Feedback, at the end')
export const Done: Story = { ...at(13, 'Submitted'), play: press('[data-act="feedback-skip"]') }

export const LeaveDialog: Story = { name: 'Leave dialog', render: () => <Screen from={5} />, play: press('[data-leave] button') }
export const SubmitDialog: Story = { name: 'Submit dialog', render: () => <Screen from={11} />, play: press('[data-act="submit"]') }

// Opened on a phone the round does not start: the candidate carries the link to a laptop.
export const OnAPhone: Story = {
  name: 'On a phone',
  render: () => (
    <div className="h-screen">
      <Phone />
    </div>
  ),
}
