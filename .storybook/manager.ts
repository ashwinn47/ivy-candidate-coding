import { addons } from 'storybook/manager-api'
import { STORY_CHANGED } from 'storybook/internal/core-events'

// The prototype stories get the whole height (v271, Aswin: "the avatar is so small in storybook link"). Under
// Storybook's bottom panel the story had less than 800 px, so Ivy (orb or avatar) showed at her small size, 100,
// where localhost, with the whole window, shows her at 380. Opening a "Candidate app/Prototype" story now hides the
// panel; leaving for another story brings it back (only if it was this that hid it). The A key still toggles it.
let hidByUs = false
addons.register('ivy/prototype-room', (api) => {
  const fit = () => {
    const id = api.getUrlState().storyId ?? ''
    const prototype = id.startsWith('candidate-app-prototype')
    if (prototype && !hidByUs) {
      api.togglePanel(false)
      hidByUs = true
    } else if (!prototype && hidByUs) {
      api.togglePanel(true)
      hidByUs = false
    }
  }
  api.on(STORY_CHANGED, fit)
  window.setTimeout(fit, 0)
})
