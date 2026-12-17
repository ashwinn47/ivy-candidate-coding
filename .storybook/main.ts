import type { StorybookConfig } from '@storybook/react-vite'
import { mergeConfig } from 'vite'

// Storybook for the candidate coding app: the Tessera components it is built from, each with its states.
// It reuses the app's own Vite setup (React, Tailwind v4) and serves `public/` for Ivy's pictures.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: { name: '@storybook/react-vite', options: {} },
  staticDirs: ['../public'],
  // No usage telemetry leaves this machine.
  core: { disableTelemetry: true },
  // The published Storybook has no server of its own: Ivy's voice and the Tavus avatar go to the
  // ivy-candidate-latest link's server, which lets this site in (api/_cors.js). Running locally, Storybook uses
  // the dev server's own (v269).
  viteFinal: (c, { configType }) => (configType === 'PRODUCTION' ? mergeConfig(c, { define: { __API_BASE__: JSON.stringify('https://ivy-candidate-latest.vercel.app') } }) : c),
}

export default config
