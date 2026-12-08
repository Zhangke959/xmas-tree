import { useEffect, useMemo, useRef, useState } from 'react'
import { MUSIC_META, THEME_META, type MusicId, type TreeTheme } from '../state/schema'
import { resetDraft, useEditor } from '../state/store'
import { buildShareUrl } from '../state/codec'
import { music } from '../lib/music'
import { TreeScene } from '../render3d/TreeScene'
import ShareSheet from './share-sheet'

type Tab = 'theme' | 'card' | 'music'

const TABS: { id: Tab; label: string }[] = [
  { id: 'theme', label: '配色' },
  { id: 'card', label: '贺卡' },
  { id: 'music', label: '音乐' },
]

const TO_MAX = 16
const FROM_MAX = 16
const TEXT_MAX = 60

export default function Editor({ onPreview }: { onPreview: () => void }) {
  const state = useEditor((s) => s.state)
  const update = useEditor((s) => s.update)

  const [tab, setTab] = useState<Tab>('theme')
  const [shareOpen, setShareOpen] = useState(false)
  const [seed, setSeed] = useState(0)
  const [armed, setArmed] = useState(false)
  const [previewing, setPreviewing] = useState<MusicId | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<TreeScene | null>(null)

  const url = useMemo(() => buildShareUrl(state), [state])
  const themeMeta = THEME_META.find((t) => t.id === state.theme) ?? THEME_META[0]

  const setTheme = (theme: TreeTheme) => update((s) => ({ ...s, theme }))
  const setMessage = (patch: Partial<typeof state.message>) =>
    update((s) => ({ ...s, message: { ...s.message, ...patch } }))

  useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), 3200)
    return () => window.clearTimeout(timer)
  }, [armed])

  const startOver = () => {
    if (!armed) {
      setArmed(true)
      return
    }
    resetDraft()
    setArmed(false)
    setSeed((v) => v + 1)
  }

  const chooseMusic = (id: MusicId) => {
    update((s) => ({ ...s, music: id }))
    if (id === 'none') {
      music.stop()
      setPreviewing(null)
      return
    }
    music.play(id)
    setPreviewing(id)
  }

  useEffect(() => {
    if (tab === 'music') return
    music.stop()
    setPreviewing(null)
  }, [tab])

  useEffect(() => () => music.stop(), [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let scene: TreeScene | undefined
    try {
      scene = new TreeScene({ canvas, theme: state.theme })
      sceneRef.current = scene
    } catch {
      // WebGL 不可用
    }
    return () => {
      scene?.dispose()
      sceneRef.current = null
    }
    // 换配色或重排时重建整棵树（开场动画从头放一遍）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.theme, seed])

  return (
    <div className="app">
      <header className="editor-head">
        <div className="brand">
          <span className="brand-mark">✦</span>
          <div>
            <h1>种一棵圣诞树</h1>
            <p className="sub">3D 粒子 · {themeMeta.label}</p>
          </div>
        </div>
        <div className="head-actions">
          <button className="btn btn-ghost" onClick={onPreview} title="预览收礼页">
            预览
          </button>
          <button className="btn btn-primary" onClick={() => setShareOpen(true)}>
            分享
          </button>
        </div>
      </header>

      <div className="stage stage3d">
        <canvas ref={canvasRef} className="stage3d-canvas" />
        <div className="stage3d-badge">3D 粒子 · 实时预览</div>
        <button
          className="stage3d-reroll"
          onClick={() => setSeed((v) => v + 1)}
          title="换一个粒子排列"
          aria-label="重新生成"
        >
          🎲
        </button>
      </div>

      <section className="panel">
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
              role="tab"
              aria-selected={tab === t.id}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="panel-body">
          {tab === 'theme' && (
            <>
              <h3>选一种颜色</h3>
              <div className="theme-grid">
                {THEME_META.map((t) => (
                  <button
                    key={t.id}
                    className={`theme-card ${state.theme === t.id ? 'active' : ''}`}
                    onClick={() => setTheme(t.id)}
                  >
                    <span className={`theme-dot theme-dot-${t.id}`} />
                    <span className="theme-name">{t.label}</span>
                    <span className="theme-desc">{t.hint}</span>
                  </button>
                ))}
              </div>
              <div className="reset-row">
                <span className="autosave-note">改动自动存在这台设备上</span>
                <button className={`reset-link ${armed ? 'armed' : ''}`} onClick={startOver}>
                  {armed ? '再点一下，清空重来' : '从一棵新的树开始'}
                </button>
              </div>
            </>
          )}

          {tab === 'card' && (
            <>
              <h3>写一张贺卡</h3>
              <div className="row">
                <label className="field">
                  <span className="field-label">致</span>
                  <input
                    value={state.message.to}
                    maxLength={TO_MAX}
                    onChange={(e) => setMessage({ to: e.target.value })}
                    placeholder="你"
                  />
                </label>
                <label className="field">
                  <span className="field-label">署名</span>
                  <input
                    value={state.message.from}
                    maxLength={FROM_MAX}
                    onChange={(e) => setMessage({ from: e.target.value })}
                    placeholder="我"
                  />
                </label>
              </div>
              <label className="field">
                <span className="field-label">祝福</span>
                <textarea
                  rows={3}
                  value={state.message.text}
                  maxLength={TEXT_MAX}
                  onChange={(e) => setMessage({ text: e.target.value })}
                  placeholder="圣诞快乐，愿这棵树替我把一整年的好运都挂在你身上。"
                />
                <span className="counter">
                  {state.message.text.length}/{TEXT_MAX}
                </span>
              </label>
            </>
          )}

          {tab === 'music' && (
            <>
              <h3>收礼时放一首曲子</h3>
              <p className="hint">点一下试听。收礼人打开后自己点右下角的音符开关，音乐才会响。</p>
              <div className="music-options">
                {MUSIC_META.map((m) => (
                  <button
                    key={m.id}
                    className={`music-option ${state.music === m.id ? 'active' : ''}`}
                    onClick={() => chooseMusic(m.id)}
                  >
                    <span className="music-option-icon">{m.id === 'none' ? '🔇' : '♪'}</span>
                    <span className="music-option-label">{m.label}</span>
                    {previewing === m.id && <span className="music-option-live">播放中</span>}
                  </button>
                ))}
              </div>
              <p className="tiny music-synth-note">
                现阶段的曲子由浏览器实时合成，不加载音频文件；换真实 MP3 等你挑好歌再说。
              </p>
            </>
          )}
        </div>
      </section>

      <footer className="actions">
        <button className="btn btn-ghost" onClick={onPreview}>
          预览
        </button>
        <button className="btn btn-primary" onClick={() => setShareOpen(true)}>
          分享这棵树
        </button>
      </footer>

      <ShareSheet
        open={shareOpen}
        url={url}
        state={state}
        captureTree={() => sceneRef.current?.snapshot() ?? ''}
        onClose={() => setShareOpen(false)}
      />
    </div>
  )
}