import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { TsrButton, TsrModal } from '../tessera'

// Tessera Console, Modal: 480 wide, padding 20, radius 8, H3 heading, close button, footer 12 apart, on the 75%
// overlay. Esc closes it, focus stays inside while it is open and goes back to the opener after.
const meta = {
  title: 'Tessera Console/Modal',
  component: TsrModal,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TsrModal>
export default meta
type Story = StoryObj

function Demo({ title, body, confirm, destructive }: { title: string; body: string; confirm: string; destructive?: boolean }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="flex h-[480px] items-center justify-center">
      <TsrButton onClick={() => setOpen(true)}>Open the modal</TsrButton>
      {open && (
        <TsrModal
          title={title}
          onClose={() => setOpen(false)}
          footer={
            <>
              <TsrButton onClick={() => setOpen(false)}>{destructive ? 'Stay' : 'Keep working'}</TsrButton>
              <TsrButton type={destructive ? 'primary-destructive' : 'primary'} onClick={() => setOpen(false)}>
                {confirm}
              </TsrButton>
            </>
          }
        >
          <p className="t-p2 text-[var(--tsr-text-body)]">{body}</p>
        </TsrModal>
      )}
    </div>
  )
}

export const LeaveTheSession: Story = {
  name: 'Leave the session',
  render: () => <Demo title="Leave the session?" body="Your work is not submitted yet. It is saved, and you can reopen this link to continue, but the session ends here if you leave." confirm="Leave" destructive />,
}

export const SubmitYourWork: Story = {
  name: 'Submit your work',
  render: () => <Demo title="Submit your work?" body="5 of 8 tests pass, 2 of 3 tickets done. This is your answer. After submitting you cannot edit the code." confirm="Submit" />,
}
