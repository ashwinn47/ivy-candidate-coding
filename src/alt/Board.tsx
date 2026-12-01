import { Excalidraw, convertToExcalidrawElements } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'

// The whiteboard itself: Excalidraw, with what does not belong in an assessment taken out of its menu (open a
// file, save, export, change the background). `onApi` hands its API to the version, which reads the board
// (what has been drawn, the words on it) and can draw on it for the presenter's Next.
type Api = Parameters<NonNullable<Parameters<typeof Excalidraw>[0]['excalidrawAPI']>>[0]
export type BoardApi = Api
// `initial` and `onChange` (v253): what was drawn, kept by the workspace, so the board survives its tab being closed
// or another tab being opened.
type Els = Parameters<NonNullable<Parameters<typeof Excalidraw>[0]['onChange']>>[0]
export type BoardElements = Els
export default function Board({ onApi, locked, initial, onChange }: { onApi?: (api: Api) => void; locked: boolean; initial?: Els; onChange?: (els: Els) => void }) {
  return (
    <div data-wb-canvas className="absolute inset-0">
      <Excalidraw
        excalidrawAPI={onApi}
        viewModeEnabled={locked}
        initialData={{ elements: initial, appState: { viewBackgroundColor: '#ffffff', currentItemFontFamily: 2 } }}
        onChange={onChange ? (els) => onChange(els) : undefined}
        UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, export: false, saveAsImage: false, toggleTheme: false, changeViewBackgroundColor: false, clearCanvas: true }, tools: { image: false } }}
      />
    </div>
  )
}

// A drawing for the presenter's Next: labelled boxes in a row with arrows between them, under what is there.
export function drawFor(api: Api, labels: string[], below: number) {
  const skeletons: Parameters<typeof convertToExcalidrawElements>[0] = []
  const W = 180
  const H = 72
  const gap = 80
  labels.forEach((text, i) => {
    const x = 80 + i * (W + gap)
    skeletons.push({ type: 'rectangle', x, y: below, width: W, height: H, label: { text, fontSize: 18 } })
    if (i < labels.length - 1) skeletons.push({ type: 'arrow', x: x + W + 8, y: below + H / 2, width: gap - 16, height: 0 })
  })
  api.updateScene({ elements: [...api.getSceneElements(), ...convertToExcalidrawElements(skeletons)] })
  api.scrollToContent(undefined, { fitToContent: true, animate: true })
}
