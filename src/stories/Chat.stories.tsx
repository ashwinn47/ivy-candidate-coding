import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { TsrBubble, TsrButton } from '../tessera'
import { speak, stopSpeaking } from '../speech'
import { IvyFace } from '../IvyVideo'

// Tessera Chat, bubbles: radius 12, padding 10, P2. Recipient on Zinc 200 with a display picture and a header;
// Sender on Blue 100 at the right. The candidate app's thread is built from these.
const meta = {
  title: 'Tessera Chat/Bubble',
  component: TsrBubble,
  args: { from: 'recipient', children: 'Before we get to the code, tell me a little about yourself.' },
  argTypes: { from: { control: 'inline-radio', options: ['recipient', 'sender'] } },
  decorators: [(Story) => <div className="w-[328px]"><Story /></div>],
} satisfies Meta<typeof TsrBubble>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Thread: Story = {
  render: () => (
    <div className="flex flex-col">
      <div className="mb-3 flex items-start gap-2">
        <IvyFace size={32} />
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="mb-1 flex items-baseline gap-2 t-p3">
            <span className="font-medium">Ivy</span>
            <span className="text-[var(--tsr-text-subtle)]">10:20</span>
          </span>
          <TsrBubble from="recipient">Before we get to the code, tell me a little about yourself and the work you have been doing.</TsrBubble>
        </span>
      </div>
      <div className="mb-3 flex flex-col items-end">
        <span className="mb-1 flex items-baseline gap-2 t-p3">
          <span className="text-[var(--tsr-text-subtle)]">10:20</span>
          <span className="font-medium">You</span>
        </span>
        <TsrBubble from="sender">I am a front-end developer with four years in React.</TsrBubble>
      </div>
      <div className="mb-3 flex items-start gap-2">
        <IvyFace size={32} />
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="mb-1 flex items-baseline gap-2 t-p3">
            <span className="font-medium">Ivy</span>
            <span className="text-[var(--tsr-text-subtle)]">10:21</span>
          </span>
          <TsrBubble from="recipient">
            <span className="caret">Thank you. Now to the coding part</span>
          </TsrBubble>
        </span>
      </div>
    </div>
  ),
}

// Ivy's line as she says it (v75): the bubble opens with her first word and a word is added at the moment she
// starts it, with a rest after a comma and a longer one after a full stop. Her sound is off, as in the app.
const SPOKEN = 'Hi Ashwin, I am Ivy. Before we get to the code, tell me a little about yourself, and the work you have been doing.'
export const TypedAsSpoken: Story = {
  name: "Ivy's line, typed as she speaks",
  render: () => {
    const [shown, setShown] = useState('')
    const [said, setSaid] = useState(false)
    const [n, setN] = useState(0)
    useEffect(() => {
      let on = true
      setShown('')
      setSaid(false)
      void speak(SPOKEN, (upto) => on && setShown(SPOKEN.slice(0, upto))).then(() => on && setSaid(true))
      return () => ((on = false), stopSpeaking())
    }, [n])
    return (
      <div className="flex min-h-[180px] flex-col">
        {shown && (
          <div className="mb-3 flex items-start gap-2">
            <IvyFace size={32} />
            <span className="flex min-w-0 flex-1 flex-col items-start">
              <span className="mb-1 flex items-baseline gap-2 t-p3">
                <span className="font-medium">Ivy</span>
                <span className="text-[var(--tsr-text-subtle)]">10:20</span>
              </span>
              <TsrBubble from="recipient">
                <span className={said ? '' : 'caret'}>{shown}</span>
              </TsrBubble>
            </span>
          </div>
        )}
        <div className="mt-auto">
          <TsrButton type="secondary-gray" onClick={() => setN((v) => v + 1)}>
            Say it again
          </TsrButton>
        </div>
      </div>
    )
  },
}
