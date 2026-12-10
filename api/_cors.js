// Who may call Ivy's server from another site (v269): the published Storybook (and its deployment addresses), and
// Storybook running locally. Everything else gets no CORS headers, so a browser on another site cannot use it.
const allowed = (origin) =>
  !!origin && (origin === 'https://ivy-candidate-stage-storybook.vercel.app' || /^https:\/\/ivy-candidate-stage-storybook-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin === 'http://localhost:6212')

export function cors(request, response) {
  const origin = request?.headers?.get('origin')
  if (!allowed(origin)) return response
  const h = new Headers(response.headers)
  h.set('access-control-allow-origin', origin)
  h.set('vary', 'origin')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h })
}

// The browser's preflight for a JSON POST from the Storybook site.
export function preflight(request) {
  const origin = request?.headers?.get('origin')
  if (!allowed(origin)) return new Response(null, { status: 204 })
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600', vary: 'origin' } })
}
