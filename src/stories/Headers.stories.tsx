import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { LiveTimer, PageHeader, PushPaneHeader } from '../RealTime'
import { TsrButton, TsrIconButton } from '../tessera'
import { Row, Sheet } from './kit'

// Tessera Real-Time: the Timer (Live MM:SS, small), the Page Header and the Push Pane Header.
const meta = { title: 'Tessera Real-Time/Headers and timer', parameters: { layout: 'padded' } } satisfies Meta
export default meta
type Story = StoryObj

const mmss = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

export const Timer: Story = {
  render: () => {
    const [s, setS] = useState(135)
    useEffect(() => {
      const t = window.setInterval(() => setS((v) => v + 1), 1000)
      return () => window.clearInterval(t)
    }, [])
    return (
      <Sheet>
        <Row label="Static">
          <LiveTimer time="02:15" label="Recording" />
        </Row>
        <Row label="Running">
          <LiveTimer time={mmss(s)} label="Recording" />
        </Row>
      </Sheet>
    )
  },
}

export const PageHeaders: Story = {
  name: 'Page header',
  render: () => (
    <div className="flex flex-col gap-6">
      <PageHeader timer={<LiveTimer time="02:15" label="Recording" />} title="Front-end developer assessment · Northwind" />
      <PageHeader
        timer={<LiveTimer time="02:15" label="Recording" />}
        title="This is an example of a very very very long title that keeps going on and on and on and on and on and on and on"
        actions={
          <TsrButton type="tertiary-destructive" icon="o-phone-down">
            Leave
          </TsrButton>
        }
      />
      <PageHeader title="Without a timer" />
    </div>
  ),
}

export const PushPaneHeaders: Story = {
  name: 'Push pane header',
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="w-[328px] border border-[var(--tsr-border-subtle)]">
        <PushPaneHeader
          title="Project task"
          chip="Northwind"
          height={45}
          actions={
            <TsrButton type="tertiary-destructive" icon="o-phone-down">
              Leave
            </TsrButton>
          }
        />
      </div>
      <div className="w-[328px] border border-[var(--tsr-border-subtle)]">
        <PushPaneHeader title="On the call, beside the page header" chip="11" height={60} actions={<TsrIconButton icon="o-minus" title="Collapse" />} />
      </div>
      <div className="w-[328px] border border-[var(--tsr-border-subtle)]">
        <PushPaneHeader title="Title only, as drawn (44)" />
      </div>
    </div>
  ),
}
