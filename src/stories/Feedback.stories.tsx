import type { Meta, StoryObj } from '@storybook/react-vite'
import { Feedback } from '../Feedback'
import { act, type Step } from './desk'

// Feedback (v109): asked for once the session is over, before the closing page. One question answered with a
// face; then, for Average or lower, what went wrong; and room for a few words. Skip passes it by.
const meta = { title: 'Candidate app/Feedback', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const page = (name: string, ...steps: Step[]): Story => ({ name, render: () => <Feedback onDone={() => {}} />, play: act(...steps) })
export const Empty = page('Nothing picked: Submit waits')
export const Low = page('Very bad: what went wrong, and a few words', { click: '[data-rate="0"]' }, { click: '[data-issue="Unclear instructions"]' }, { into: '#feedback-text', type: 'The terminal did not take the command I expected.' })
export const Average = page('Average: the issues are still asked', { click: '[data-rate="2"]' })
export const High = page('Very good: only a few words', { click: '[data-rate="4"]' })
