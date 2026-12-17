import { Excalidraw } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'

// The whiteboard itself: Excalidraw, with what does not belong in an assessment taken out of its menu (open a
// file, save, export, change the background). `onApi` hands its API to the version, which reads the board
// (what has been drawn, the words on it).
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
