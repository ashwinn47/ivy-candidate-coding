import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { CameraCard, CameraView, SAMPLE_PHOTO, STYLES, samplePic, type CamAvatars } from '../CameraAvatars'

// The candidate's avatar from their camera (v337): the steps that take the place of the characters in the avatar
// pane on the opening call, each held still, with the sample person's pictures.
const meta = { title: 'Candidate app/Avatar from camera', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const none = () => {}
const base: CamAvatars = { state: 'ready', step: 'ready', sample: true, photo: null, pics: {}, stream: null, open: none, close: none, retake: none, count: none, shoot: async () => true, use: none }
const all = Object.fromEntries(STYLES.map((s) => [s.id, samplePic(s.id)]))

function Pane({ cam, at = 3 }: { cam: Partial<CamAvatars>; at?: number }) {
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <aside className="flex h-screen w-[400px] flex-col border-r border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
      <CameraView cam={{ ...base, ...cam }} at={at} chosen={chosen} acts={{ back: none, shoot: none, retake: none, use: none, pick: setChosen }} onClose={cam.step === 'styles' ? none : undefined} />
    </aside>
  )
}
const step = (name: string, cam: Partial<CamAvatars>, at?: number): Story => ({ name, render: () => <Pane cam={cam} at={at} /> })

export const Card: Story = {
  name: 'The card over the characters',
  render: () => (
    <div className="flex w-[400px] flex-col p-5">
      <CameraCard cam={base} onOpen={none} />
    </div>
  ),
}
export const Ready = step('1. Take your photo', {})
export const Count = step('2. The count', { step: 'count' }, 2)
export const Review = step('3. Use this photo?', { step: 'review', photo: SAMPLE_PHOTO })
export const Drawing = step('4. Drawing: the first two are in', { step: 'styles', state: 'making', pics: { anime: samplePic('anime'), cartoon: samplePic('cartoon') } })
export const Styles = step('5. Pick a style: press one to try it', { step: 'styles', state: 'made', pics: all })
export const OneFailed = step('One style did not come out', { step: 'styles', state: 'made', pics: { ...all, comic: null } })
export const Failed = step('None came: try again', { step: 'styles', state: 'failed' })
