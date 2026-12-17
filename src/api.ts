// Where Ivy's server is (v269). Empty on localhost and on the deployed app links, which serve /api themselves. In the
// published Storybook, which has no server, it is the ivy-candidate-latest link's server (set in .storybook/main.ts),
// so the voice and the Tavus avatar work there as on localhost.
declare const __API_BASE__: string
export const api = (path: string) => (typeof __API_BASE__ === 'string' ? __API_BASE__ : '') + path
