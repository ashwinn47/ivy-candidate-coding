import type { Preview } from '@storybook/react-vite'
import '../src/index.css'

// Tessera tokens come with the app's stylesheet. The toolbar switches light and dark the way the app does:
// a `dark` class and `data-theme` on the root element.
const preview: Preview = {
  parameters: {
    layout: 'centered',
    controls: { expanded: true },
    options: { storySort: { order: ['Candidate app', ['Prototype', 'Landing', 'Screens', 'Set-up', 'Brief walkthrough', 'Chat and call', 'Chat parts', 'Project map', 'Off the path', 'Workspace', 'Tests, README and Preview', 'Feedback', 'Ivy and the end page', 'Call controls'], 'Tessera Console', 'Tessera Chat', 'Tessera Real-Time'] } },
  },
  globalTypes: {
    theme: {
      description: 'Tessera mode',
      toolbar: { title: 'Mode', icon: 'circlehollow', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, ctx) => {
      const dark = ctx.globals.theme === 'dark'
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.body.style.background = 'var(--tsr-bg-surface)'
      return (
        <div className="t-p2 text-[var(--tsr-text-primary)]">
          <Story />
        </div>
      )
    },
  ],
}

export default preview
