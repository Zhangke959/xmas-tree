import { useEffect, useRef, useState } from 'react'
import type { TreeState } from '../state/schema'
import { music } from '../lib/music'
import { TreeScene } from '../render3d/TreeScene'

interface ViewerProps {
  state: TreeState
  preview?: boolean
  onClose?: () => void
}

export function Viewer({ state, preview = false, onClose }: ViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [musicOn, setMusicOn] = useState(false)

  const toggleMusic = () => setMusicOn((on) => !on)

  useEffect(() => {
    if (musicOn && state.music !== 'none') music.play(state.music)
    else music.stop()
  }, [state.music, musicOn])

  useEffect(() => () => music.stop(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let scene: TreeScene | undefined
    try {
      scene = new TreeScene({ canvas, theme: state.theme })
    } catch {
      // WebGL 不可用：保留渐变背景
    }
    return () => scene?.dispose()
  }, [state.theme])

  return (
    <div className={`viewer viewer3d ${preview ? 'viewer-preview' : ''}`}>
      <div className="scene3d">
        <canvas ref={canvasRef} className="tree-canvas3d" />
        <div className="scene3d-glow" />
        {preview && (
          <div className="top3d">
            <div className="chip3d">
              <span>✦</span> 预览模式
            </div>
            <button className="ghost3d" onClick={onClose}>
              回到编辑
            </button>
          </div>
        )}

        {state.music !== 'none' && (
          <button
            className={`music-toggle ${musicOn ? 'on' : ''}`}
            onClick={toggleMusic}
            aria-label={musicOn ? '关闭背景音乐' : '播放背景音乐'}
            title={musicOn ? '关闭背景音乐' : '播放背景音乐'}
          >
            {musicOn ? '♫' : '♪'}
          </button>
        )}
      </div>

      {(state.message.text || state.message.to) && (
        <div className="viewer-note">
          <p className="viewer-note-to">致 {state.message.to || '你'}</p>
          <p className="viewer-note-text">{state.message.text}</p>
          <p className="viewer-note-sign">—— {state.message.from || '我'}</p>
        </div>
      )}
    </div>
  )
}

export default Viewer