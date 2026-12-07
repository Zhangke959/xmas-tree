import { useEffect, useState } from 'react'
import type { TreeState } from '../state/schema'
import { decodeState, parsePayloadFromHash } from '../state/codec'
import { useEditor } from '../state/store'
import Editor from '../features/editor'
import Viewer from '../features/viewer'

function readShared(): TreeState | null {
  const payload = parsePayloadFromHash(window.location.hash)
  return payload ? decodeState(payload) : null
}

function Preview({ onClose }: { onClose: () => void }) {
  const state = useEditor((s) => s.state)
  return (
    <div className="preview-layer">
      <Viewer state={state} preview onClose={onClose} />
    </div>
  )
}

export default function App() {
  const [shared, setShared] = useState<TreeState | null>(readShared)
  const [previewing, setPreviewing] = useState(false)

  useEffect(() => {
    const onHash = () => setShared(readShared())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const plant = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setShared(null)
    setPreviewing(false)
  }

  if (shared) {
    return <Viewer state={shared} onPlant={plant} />
  }

  return (
    <>
      <Editor onPreview={() => setPreviewing(true)} />
      {previewing && <Preview onClose={() => setPreviewing(false)} />}
    </>
  )
}