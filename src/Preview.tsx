import { useEffect, useRef, useState } from 'react'
import { compile, runApp } from './sandbox'
import type { File } from './task'

// The Preview: the candidate's app, rendered for real from the files as they are, in a frame of its own. Every
// change rebuilds it after a short pause, as a dev server would reload. While the code is half typed and does not
// build, the last version that built stays on screen; only if it is still broken after a moment does a banner say
// so, over that last version. An error at run time shows the same way.
// The last set of files that built, kept while the Preview tab is closed too (the workspace reports it), so a
// Preview opened on broken code still has a working version to show.
let lastGood: File[] | null = null
const builds = (files: File[]): string | null => {
  try {
    for (const f of files) if (/\.(js|jsx)$/.test(f.name) && !/\.test\./.test(f.name)) compile(f.name, f.value)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}
export function rememberIfItBuilds(files: File[]) {
  if (!builds(files)) lastGood = files
}

export function Preview({ files, search = '' }: { files: File[]; search?: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [error, setError] = useState<string | null>(null)
  const filesRef = useRef(files)
  filesRef.current = files
  // What is on screen now, and how to take it down when the next build replaces it.
  const dispose = useRef<(() => void) | null>(null)
  const [hasBuilt, setHasBuilt] = useState(false)
  // Only what the app is built from; tests and notes do not reload it.
  const sources = files.filter((f) => /\.(jsx?|css|json|html)$/.test(f.name) && !/\.test\./.test(f.name))
  const code = sources.map((f) => `${f.name}\n${f.value}`).join('\n')
  useEffect(() => {
    let late = 0
    const t = window.setTimeout(() => {
      const win = ref.current?.contentWindow
      if (!win) return
      // Compile first, without touching what is on screen.
      const broken = builds(filesRef.current)
      if (broken) {
        // Nothing on screen yet (the tab was just opened): put up the last version that built.
        if (!dispose.current && lastGood) {
          dispose.current = runApp(lastGood, win, search, () => {})
          setHasBuilt(true)
        }
        // Probably mid-edit: say so only if it stays broken.
        late = window.setTimeout(() => setError(broken), 1200)
        return
      }
      setError(null)
      lastGood = filesRef.current
      dispose.current?.()
      dispose.current = runApp(filesRef.current, win, search, setError)
      setHasBuilt(true)
    }, 300)
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(late)
    }
  }, [code, search])
  useEffect(() => () => dispose.current?.(), [])
  return (
    <div className="relative h-full bg-white">
      <iframe ref={ref} title="Preview of the app" srcDoc="<!doctype html><html lang='en'><head></head><body></body></html>" className={`h-full w-full border-0 bg-white transition-opacity duration-200 ${error ? 'opacity-50' : 'opacity-100'}`} />
      {error && (
        <div role="alert" className="absolute inset-x-4 top-4 rounded-lg border border-[var(--tsr-warning-strong)]/40 bg-[var(--tsr-warning-surface)] p-3 t-p3 shadow-md">
          <div className="font-medium text-[var(--tsr-warning-strong)]">The code does not build yet</div>
          <div className="mono mt-1 whitespace-pre-wrap text-[var(--tsr-text-primary)]">{error}</div>
          {hasBuilt && <div className="mt-1 text-[var(--tsr-text-body)]">Showing the last version that built. It updates when the code builds again.</div>}
        </div>
      )}
    </div>
  )
}
