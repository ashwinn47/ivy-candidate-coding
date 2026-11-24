import type { StorybookConfig } from '@storybook/react-vite'

// Storybook for the candidate coding app: the Tessera components it is built from, each with its states.
// It reuses the app's own Vite setup (React, Tailwind v4) and serves `public/` for Ivy's pictures.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: { name: '@storybook/react-vite', options: {} },
  staticDirs: ['../public'],
  // No usage telemetry leaves this machine.
  core: { disableTelemetry: true },
}

export default config
