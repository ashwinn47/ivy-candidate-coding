// The candidate's avatar from their camera (v322, UX-1356 item 5; Mani on 4 Dec: "generate the candidate's avatar
// from their camera photo in a few styles, 5 or 6 variations, use the ChatGPT image model"). Shared by the dev server
// (vite.config.ts) and the deployed site (api/avatar.js). One still from the camera goes to OpenAI's image edit with
// one style's prompt and comes back as a picture. Needs OPENAI_API_KEY; OPENAI_IMAGE_MODEL picks the model
// (gpt-image-1 by default). The page names a style by id only: the prompts stay here.
// Files starting with "_" are not routes.
const LIKENESS = 'Keep their likeness: face shape, hair, skin tone, glasses if any. Head and shoulders, facing the viewer, a friendly look, centred. Plain soft background in one colour. No text, no frame.'
export const STYLES = {
  anime: `Redraw this person as an anime character portrait: clean line art, soft cel shading, bright eyes. ${LIKENESS}`,
  cartoon: `Redraw this person as a flat modern cartoon avatar: bold simple shapes, smooth colour, light shading. ${LIKENESS}`,
  woodcut: `Redraw this person as a woodcut print: carved black ink lines on warm paper, one accent colour. ${LIKENESS}`,
  comic: `Redraw this person as a comic book portrait: confident ink outlines, halftone dots, bright flat colour. ${LIKENESS}`,
  watercolour: `Paint this person as a loose watercolour portrait: soft washes, visible paper texture, gentle colour. ${LIKENESS}`,
  clay: `Turn this person into a small 3D clay figure, like a collectible toy, soft studio light. ${LIKENESS}`,
}
export const avatarKey = () => process.env.OPENAI_API_KEY

// Returns { image } (a data address of a JPEG) or { status, error }.
export async function makeAvatar(key, image, style, model) {
  const prompt = STYLES[style]
  const m = typeof image === 'string' ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(image) : null
  if (!prompt || !m || image.length > 4_000_000) return { status: 400, error: 'Bad request' }
  const form = new FormData()
  form.append('model', model || 'gpt-image-1')
  form.append('image', new Blob([Buffer.from(m[2], 'base64')], { type: `image/${m[1]}` }), `you.${m[1] === 'jpeg' ? 'jpg' : m[1]}`)
  form.append('prompt', prompt)
  form.append('size', '1024x1024')
  form.append('quality', 'low')
  form.append('output_format', 'jpeg')
  form.append('output_compression', '82')
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: form })
  const j = await r.json().catch(() => null)
  const b64 = j?.data?.[0]?.b64_json
  if (!r.ok || !b64) return { status: 502, error: String(j?.error?.message || `OpenAI ${r.status}`).slice(0, 300) }
  return { image: `data:image/jpeg;base64,${b64}` }
}
