import { useEffect, useRef, useState } from 'react'
import { useMicLevel, useNod, useVoiceLevel, type OrbTurn } from './IvyOrb'
import { Aura } from './IvyVideo'
import { IvyAvatar } from './IvyAvatar'

// Ivy in 3D (v262: "try the vrm route ... coding with 3d n coding 2 with 3d"), the free stand-in for a Meta Muse
// style avatar. A VRM model drawn with three.js and @pixiv/three-vrm, framed on her head in a disc, in the orb's box
// at the orb's sizes so she shows wherever the orb did, with the aura of the video version behind her.
// The model: pixiv's "VRM1_Constraint_Twist_Sample" (VRM 1.0, (c) 2022 pixiv Inc., VRM Public License 1.0; its own
// terms, read from the file: anyone may use it, companies included, no credit needed, may be modified and
// redistributed), served from /models/ivy.vrm.
// What moves: her mouth with her voice while she speaks (the five mouth shapes aa, ih, ou, ee, oh, cycled with the
// syllables), a blink every three to five seconds, her eyes on the camera, a slow sway of the head, a lean and a nod
// while she listens (with each word she takes in), a light smile while she speaks and a fuller one at the end.
// three.js is loaded only here, so the other versions do not carry it. Until the model is in (a second or two) the
// drawn avatar stands in; if it cannot be drawn (no WebGL), the drawn avatar stays.
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
let file: Promise<ArrayBuffer> | null = null
const modelFile = () => (file ??= fetch('/models/ivy.vrm').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`model ${r.status}`)))))

export function IvyVrm(p: Props) {
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  const face = Math.round(p.size * (small ? 0.78 : 0.82))
  const voice = useVoiceLevel(p.turn === 'ivy' && p.speaking)
  const mic = useMicLevel(p.turn === 'you' && p.level === undefined)
  const nodding = useNod(p.nod)
  const level = p.turn === 'ivy' && p.speaking ? voice : p.turn === 'you' ? (p.level ?? mic) : 0
  // What the drawing loop reads each frame.
  const live = useRef({ turn: p.turn, speaking: p.speaking, level, nod: nodding })
  live.current = { turn: p.turn, speaking: p.speaking, level, nod: nodding }
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  // The aura's own clock and eased level (as in IvyVideo).
  const [t, setT] = useState(0)
  const eased = useRef(0)
  eased.current += (level - eased.current) * (level > eased.current ? 0.35 : 0.08)

  useEffect(() => {
    let dead = false
    let raf = 0
    let dispose = () => {}
    ;(async () => {
      try {
        const [THREE, { GLTFLoader }, { VRMLoaderPlugin, VRMUtils }] = await Promise.all([import('three'), import('three/examples/jsm/loaders/GLTFLoader.js'), import('@pixiv/three-vrm')])
        const buf = await modelFile()
        if (dead || !host.current) return
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
        renderer.setSize(face, face)
        renderer.outputColorSpace = THREE.SRGBColorSpace
        host.current.appendChild(renderer.domElement)
        renderer.domElement.style.width = renderer.domElement.style.height = '100%'
        const scene = new THREE.Scene()
        scene.add(new THREE.AmbientLight(0xffffff, 1.6))
        const sun = new THREE.DirectionalLight(0xffffff, 2.2)
        sun.position.set(0.4, 1.2, 1.5)
        scene.add(sun)
        const loader = new GLTFLoader()
        loader.register((parser) => new VRMLoaderPlugin(parser))
        const gltf = await loader.parseAsync(buf.slice(0), '')
        if (dead) return renderer.dispose()
        const vrm = gltf.userData.vrm
        VRMUtils.removeUnnecessaryVertices(gltf.scene)
        VRMUtils.combineSkeletons?.(gltf.scene)
        scene.add(vrm.scene)
        // VRM 1.0 faces +Z; the camera looks at her from the front.
        const head = vrm.humanoid.getNormalizedBoneNode('head')
        const neck = vrm.humanoid.getNormalizedBoneNode('neck')
        const spine = vrm.humanoid.getNormalizedBoneNode('upperChest') ?? vrm.humanoid.getNormalizedBoneNode('chest')
        // Arms down from the T pose, so the shoulders sit naturally at the foot of the frame.
        const lu = vrm.humanoid.getNormalizedBoneNode('leftUpperArm')
        const ru = vrm.humanoid.getNormalizedBoneNode('rightUpperArm')
        if (lu) lu.rotation.z = -1.25
        if (ru) ru.rotation.z = 1.25
        vrm.update(0)
        vrm.scene.updateMatrixWorld(true)
        const hp = new THREE.Vector3()
        head?.getWorldPosition(hp)
        const camera = new THREE.PerspectiveCamera(17, 1, 0.1, 20)
        // Her whole head with a little room above, and the tops of her shoulders.
        camera.position.set(hp.x, hp.y + 0.01, hp.z + 1.5)
        camera.lookAt(hp.x, hp.y - 0.03, hp.z)
        if (vrm.lookAt) vrm.lookAt.target = camera
        const clock = new THREE.Clock()
        let blinkAt = 1.5
        const ex = vrm.expressionManager
        const set = (k: string, v: number) => ex?.setValue(k, Math.max(0, Math.min(1, v)))
        const loop = () => {
          raf = requestAnimationFrame(loop)
          const dt = Math.min(0.05, clock.getDelta())
          const s = clock.elapsedTime
          const { turn, speaking, level: lv, nod } = live.current
          const talking = turn === 'ivy' && speaking
          // Mouth: the five shapes cycled with the syllables, opened by the voice.
          const syll = Math.floor(s * 7) % 5
          const shapes = ['aa', 'ih', 'ou', 'ee', 'oh']
          shapes.forEach((k, i) => set(k, talking ? (i === syll ? lv * 0.95 : i === 0 ? lv * 0.25 : 0) : 0))
          // Blink.
          if (s > blinkAt + 0.14) blinkAt = s + 3 + Math.random() * 2
          set('blink', s >= blinkAt && s < blinkAt + 0.14 ? 1 : 0)
          // Mood.
          set('happy', turn === 'done' ? 0.7 : talking ? 0.18 : 0.08)
          set('relaxed', turn === 'you' ? 0.25 : 0)
          // Head: a slow sway, a lean while listening, a dip with each word taken in.
          if (!still) {
            if (neck) {
              neck.rotation.y = Math.sin(s * 0.5) * 0.06
              neck.rotation.z = turn === 'you' ? 0.07 : Math.sin(s * 0.37) * 0.025
              neck.rotation.x = (turn === 'you' ? lv * 0.08 : 0) + nod * 0.12 + (talking ? lv * 0.03 : 0)
            }
            if (spine) spine.rotation.x = Math.sin(s * 1.1) * 0.01
          }
          vrm.update(dt)
          renderer.render(scene, camera)
        }
        loop()
        setState('ready')
        dispose = () => {
          cancelAnimationFrame(raf)
          VRMUtils.deepDispose(vrm.scene)
          renderer.dispose()
          renderer.domElement.remove()
        }
      } catch {
        if (!dead) setState('failed')
      }
    })()
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      dispose()
    }
  }, [face])

  // The aura's clock.
  useEffect(() => {
    if (still) return
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 33) return
      last = now
      setT(now / 1000)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  if (state === 'failed') return <IvyAvatar {...p} />
  const lv = still ? 0 : eased.current
  return (
    <span data-ivy-vrm={state === 'ready' ? p.turn : 'loading'} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <Aura turn={p.turn} level={lv} face={face} small={small} spin={(t * (18 + lv * 50)) % 360} />
      <span className="relative overflow-hidden rounded-full" style={{ width: face, height: face, background: 'linear-gradient(180deg, #f8fafc, #e2e8f0)' }}>
        <div ref={host} aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} role="img" className={`h-full w-full transition-opacity duration-300 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
      </span>
    </span>
  )
}
