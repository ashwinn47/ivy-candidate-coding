import type { Meta, StoryObj } from '@storybook/react-vite'
import { TsrButton, TsrGradientButton, TsrIconButton } from '../tessera'
import { Row, Sheet } from './kit'

// Tessera Console, Button: 36 high, radius 8, padding 8/12, label in L1. Disabled is 50% opacity.
const meta = {
  title: 'Tessera Console/Button',
  component: TsrButton,
  args: { children: 'Button CTA', type: 'primary' },
  argTypes: { type: { control: 'select', options: ['primary', 'primary-destructive', 'secondary-gray', 'tertiary-gray', 'tertiary-color', 'tertiary-destructive'] } },
} satisfies Meta<typeof TsrButton>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const TYPES = ['primary', 'primary-destructive', 'secondary-gray', 'tertiary-gray', 'tertiary-color', 'tertiary-destructive'] as const
export const Types: Story = {
  render: () => (
    <Sheet>
      {TYPES.map((t) => (
        <Row key={t} label={t}>
          <TsrButton type={t}>Button CTA</TsrButton>
          <TsrButton type={t} icon="o-check">
            Leading icon
          </TsrButton>
          <TsrButton type={t} iconRight="o-arrow-right">
            Trailing icon
          </TsrButton>
          <TsrButton type={t} disabled>
            Disabled
          </TsrButton>
        </Row>
      ))}
    </Sheet>
  ),
}

// The buttons as the candidate app uses them.
export const InTheApp: Story = {
  name: 'In the app',
  render: () => (
    <Sheet>
      <Row label="Leave">
        <TsrButton type="tertiary-destructive" icon="o-phone-down">
          Leave
        </TsrButton>
      </Row>
      <Row label="Bottom bar">
        <TsrButton icon="o-play" iconClass="text-[var(--tsr-success-strong)]">
          Run tests
        </TsrButton>
        <TsrButton type="primary" icon="o-check">
          Submit
        </TsrButton>
      </Row>
      <Row label="Confirm">
        <TsrButton>Stay</TsrButton>
        <TsrButton type="primary-destructive">Leave</TsrButton>
      </Row>
      <Row label="Gradient">
        <TsrGradientButton>Ask Ivy</TsrGradientButton>
      </Row>
    </Sheet>
  ),
}

export const IconButtons: Story = {
  name: 'Icon buttons',
  render: () => (
    <Sheet>
      <Row label="Tertiary gray, 36">
        <TsrIconButton icon="o-microphone" title="Mute" />
        <TsrIconButton icon="o-microphone-slash" title="Unmute" selected />
        <TsrIconButton icon="o-video-camera" title="Turn the camera off" />
        <TsrIconButton icon="o-video-camera-slash" title="Turn the camera on" selected />
        <TsrIconButton icon="o-hand-raised" title="Raise your hand" />
        <TsrIconButton icon="o-cog-6-tooth" title="Settings" />
        <TsrIconButton icon="o-cog-6-tooth" title="Disabled" disabled />
      </Row>
      <Row label="Other types">
        <TsrIconButton icon="o-plus" title="Secondary gray" type="secondary-gray" />
        <TsrIconButton icon="o-plus" title="Tertiary color" type="tertiary-color" />
        <TsrIconButton icon="o-plus" title="Primary" type="primary" />
        <TsrIconButton icon="o-plus" title="Round" type="secondary-gray" round />
      </Row>
      <Row label="20">
        <TsrIconButton icon="o-x-mark" title="Close" size={20} />
        <TsrIconButton icon="o-ellipsis-horizontal" title="More" size={20} />
      </Row>
    </Sheet>
  ),
}
