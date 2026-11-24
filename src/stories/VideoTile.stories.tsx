import type { Meta, StoryObj } from '@storybook/react-vite'
import { NameTag, VideoTile, avatarSize } from '../RealTime'
import { IvyPresence } from '../Ivy'
import { Row, Sheet } from './kit'

// Tessera Real-Time, Video Tile: radius 8, 1 px border-subtle, a 2 px interactive-link border while the person
// speaks. Camera off shows bg-muted with the avatar. The Name Tag sits 8 from the bottom left corner.
// A stand-in for a camera picture: the stories have no camera, and no person's photograph is used.
const Picture = () => <div className="absolute inset-0 bg-[linear-gradient(135deg,var(--tsr-bg-accent-elevated),var(--tsr-bg-elevated))]" />

const meta = {
  title: 'Tessera Real-Time/Video Tile',
  component: VideoTile,
  args: { on: true, speaking: false, name: 'Ashwin Nair', mic: 'on', hand: false, initials: 'AN' },
  argTypes: { mic: { control: 'inline-radio', options: ['on', 'off', undefined] } },
  render: (args) => (
    <VideoTile {...args} avatarPx={avatarSize(172)} style={{ width: 284, height: 172 }}>
      <Picture />
    </VideoTile>
  ),
} satisfies Meta<typeof VideoTile>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const S = { width: 284, height: 172 }
export const States: Story = {
  render: () => (
    <Sheet>
      <Row label="Camera on">
        <VideoTile on name="Ashwin Nair" mic="on" style={S}>
          <Picture />
        </VideoTile>
        <VideoTile on speaking name="Ashwin Nair" mic="on" style={S}>
          <Picture />
        </VideoTile>
      </Row>
      <Row label="Camera off">
        <VideoTile on={false} name="Ashwin Nair" mic="on" initials="AN" avatarPx={64} style={S} />
        <VideoTile on={false} speaking name="Ashwin Nair" mic="on" initials="AN" avatarPx={64} style={S} />
      </Row>
      <Row label="Muted, hand raised">
        <VideoTile on name="Ashwin Nair" mic="off" style={S}>
          <Picture />
        </VideoTile>
        <VideoTile on name="Ashwin Nair" mic="on" hand style={S}>
          <Picture />
        </VideoTile>
      </Row>
      <Row label="Ivy's box: quiet, speaking">
        <VideoTile on name="Ivy" style={S}>
          <IvyPresence state="quiet" mark={56} />
        </VideoTile>
        <VideoTile on speaking name="Ivy" style={S}>
          <IvyPresence state="speaking" mark={56} />
        </VideoTile>
      </Row>
    </Sheet>
  ),
}

export const Sizes: Story = {
  render: () => (
    <Sheet>
      <Row label="Channel tile, 148 x 89">
        <VideoTile on name="Ivy" style={{ width: 148, height: 89 }}>
          <IvyPresence state="quiet" />
        </VideoTile>
        <VideoTile on={false} name="Ashwin Nair" mic="on" initials="AN" avatarPx={avatarSize(89)} style={{ width: 148, height: 89 }} />
      </Row>
      <Row label="S, 284 x 172">
        <VideoTile on={false} name="Ashwin Nair" mic="on" initials="AN" avatarPx={avatarSize(172)} style={S} />
      </Row>
      <Row label="M, 390 x 250">
        <VideoTile on={false} name="Ashwin Nair" mic="on" initials="AN" avatarPx={avatarSize(250)} style={{ width: 390, height: 250 }} />
      </Row>
    </Sheet>
  ),
}

export const NameTags: Story = {
  name: 'Name tag',
  render: () => (
    <Sheet>
      <Row label="Name only">
        <NameTag name="Ivy" />
      </Row>
      <Row label="Mic on">
        <NameTag name="Ashwin Nair" mic="on" />
      </Row>
      <Row label="Muted">
        <NameTag name="Ashwin Nair" mic="off" />
      </Row>
      <Row label="Hand raised">
        <NameTag name="Ashwin Nair" mic="on" hand />
      </Row>
    </Sheet>
  ),
}
