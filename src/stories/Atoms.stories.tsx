import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Fa, TsrBadge, TsrBanner, TsrCheckbox, TsrChip, TsrMenu, TsrMenuItem, TsrPillTabs, TsrProgress, TsrSearch, TsrSpinner, TsrTabs, TsrTag, TsrTooltip, type ChipColor } from '../tessera'
import { Row, Sheet } from './kit'

// The smaller Tessera Console parts the app uses: chips, tags, checkbox, tabs, menu, search, progress, banner.
const meta = { title: 'Tessera Console/Atoms' } satisfies Meta
export default meta
type Story = StoryObj

const CHIPS: ChipColor[] = ['gray', 'ltgray', 'purple', 'blue', 'orange', 'red', 'green', 'amber']
export const ChipsAndTags: Story = {
  name: 'Chips, badge, tag',
  render: () => (
    <Sheet>
      <Row label="Chip">
        {CHIPS.map((c) => (
          <TsrChip key={c} color={c}>
            {c}
          </TsrChip>
        ))}
      </Row>
      <Row label="Badge">
        <TsrBadge>3</TsrBadge>
        <TsrBadge>12</TsrBadge>
      </Row>
      <Row label="Tag">
        <TsrTag>React</TsrTag>
        <TsrTag onClick={() => {}}>Clickable</TsrTag>
      </Row>
    </Sheet>
  ),
}

export const Checkbox: Story = {
  render: () => {
    const [on, setOn] = useState(false)
    return (
      <Sheet>
        <Row label="States">
          <TsrCheckbox on={false} />
          <TsrCheckbox on />
        </Row>
        <Row label="Recording consent">
          <button type="button" role="checkbox" aria-checked={on} onClick={() => setOn((v) => !v)} className="flex max-w-[420px] items-start gap-2 text-left">
            <span className="mt-px flex">
              <TsrCheckbox on={on} />
            </span>
            <span className="t-p3">I agree to this session being recorded. It helps the team review my answers.</span>
          </button>
        </Row>
      </Sheet>
    )
  },
}

export const Tabs: Story = {
  render: () => {
    const [pill, setPill] = useState<'changes' | 'history'>('changes')
    const [tab, setTab] = useState<'all' | 'failed' | 'passed'>('all')
    return (
      <Sheet>
        <Row label="Pill tabs">
          <TsrPillTabs label="Changes or history" value={pill} onChange={setPill} tabs={[{ key: 'changes', label: 'Changes' }, { key: 'history', label: 'History' }]} />
        </Row>
        <Row label="Secondary tabs">
          <TsrTabs label="Tests" value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All' }, { key: 'failed', label: 'Failed', badge: 3 }, { key: 'passed', label: 'Passed' }]} />
        </Row>
      </Sheet>
    )
  },
}

export const Menu: Story = {
  render: () => {
    const [picked, setPicked] = useState('FaceTime HD Camera')
    return (
      <TsrMenu width={300}>
        {['FaceTime HD Camera', 'Studio Display Camera', 'Continuity Camera'].map((d) => (
          <TsrMenuItem key={d} selected={d === picked} onClick={() => setPicked(d)}>
            {d}
          </TsrMenuItem>
        ))}
        <TsrMenuItem icon={<Fa name="o-cog-6-tooth" size={16} />} secondary="System">
          Open system settings
        </TsrMenuItem>
        <TsrMenuItem disabled>Disabled item</TsrMenuItem>
      </TsrMenu>
    )
  },
}

export const SearchProgressSpinner: Story = {
  name: 'Search, progress, spinner',
  render: () => {
    const [q, setQ] = useState('')
    return (
      <Sheet>
        <Row label="Search">
          <TsrSearch value={q} onChange={setQ} placeholder="Find a file" />
        </Row>
        <Row label="Progress">
          <TsrProgress value={0} />
          <TsrProgress value={45} />
          <TsrProgress value={100} />
        </Row>
        <Row label="Spinner">
          <TsrSpinner />
          <TsrSpinner size={24} />
        </Row>
      </Sheet>
    )
  },
}

export const Banner: Story = {
  render: () => (
    <div className="flex w-[520px] flex-col gap-3">
      <TsrBanner title="Connection lost">Your work is saved up to a moment ago. Reconnecting.</TsrBanner>
      <TsrBanner tone="info" title="Read only">
        This file came with the project and cannot be edited.
      </TsrBanner>
    </div>
  ),
}

// Tooltip: bg-tooltip, radius 8, L2, arrow 16 by 6. Hover the marks, or tab to them. Near an edge of the window
// it keeps to that side; with no room above it goes under.
export const Tooltip: Story = {
  render: () => (
    <Sheet>
      <Row label="On an icon">
        <TsrTooltip text="Run npm install in the Terminal first">
          <span className="flex h-5 w-5 items-center justify-center text-[var(--tsr-warning-strong)]">
            <Fa name="o-exclamation-circle" size={14} />
          </span>
        </TsrTooltip>
      </Row>
      <Row label="On words">
        <TsrTooltip text="Autosaved a moment ago">
          <span className="t-p3 text-[var(--tsr-text-body)]">Autosave on</span>
        </TsrTooltip>
      </Row>
    </Sheet>
  ),
}

