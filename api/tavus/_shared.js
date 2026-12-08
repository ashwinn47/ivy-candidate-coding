// Tavus on the deployed site (v268): the same routes as the dev server's (vite.config.ts), as Vercel functions, so the
// "with avatar" versions work on a link once TAVUS_API_KEY is set in the project's environment. The key stays on the
// server. Files starting with "_" are not routes.
export const TAVUS = 'https://tavusapi.com/v2'
export const IVY_FACE = 'r991fc9af2be' // the stock face named "Ivy"
// v303: the faces a page may ask for by id (Coding 4's is r6aee61efd1c); anything else gets the stock Ivy.
// v322: and the four stock faces Coding 4 offers beside it (Olivia, Anna, Raj, Benjamin).
export const FACES = [IVY_FACE, 'r6aee61efd1c', 'rc2146c13e81', 'ra066ab28864', 'rf4703150052', 'rca8a38779a8', 'r9d30b0e55ac', 'r92debe21318', 'rdf61be0d4e1', 'r1af76e94d00']
export const faceOf = (asked) => (typeof asked === 'string' && FACES.includes(asked) ? asked : IVY_FACE)
export const PAL_NAME = 'Ivy candidate app (echo)'
export const key = () => process.env.TAVUS_API_KEY
export async function call(path, init = {}) {
  const r = await fetch(TAVUS + path, { ...init, headers: { 'x-api-key': key(), 'content-type': 'application/json', ...(init.headers || {}) } })
  const j = await r.json().catch(() => null)
  return { ok: r.ok, status: r.status, j }
}
// The echo PAL, made once on the account and found again by its name.
export async function findPal() {
  const list = await call('/pals?limit=100')
  const got = (list.j?.data || []).find((x) => (x.pal_name ?? x.persona_name) === PAL_NAME)
  if (got) return String(got.pal_id ?? got.persona_id)
  const made = await call('/pals', { method: 'POST', body: JSON.stringify({ pal_name: PAL_NAME, pipeline_mode: 'echo', default_face_id: IVY_FACE }) })
  if (!made.ok) throw new Error(`PAL ${made.status}`)
  return String(made.j?.pal_id ?? made.j?.persona_id)
}
