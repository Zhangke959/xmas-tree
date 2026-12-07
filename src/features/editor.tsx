import { useState } from 'react'
import type { GiftKind, MusicId, OrnamentKind, PaletteId, SceneId, SnowLevel, TreeStyle, Topper } from '../state/schema'
import {
  MUSIC_META,
  ORNAMENT_META,
  PALETTE_COLORS,
  SCENE_META,
  STOCKING_SKINS,
  TREE_META,
} from '../state/schema'
import { useEditor } from '../state/store'
import { buildShareUrl } from '../state/codec'
import Tree from '../render/tree'
import { Scene } from '../render/scene'
import Snow from '../render/snow'
import { OrnamentIcon } from '../render/ornaments'
import { music } from '../lib/music'
import ShareSheet from './share-sheet'

type Tab = 'scene' | 'tree' | 'orn' | 'sock' | 'msg' | 'music'

const TABS: { id: Tab; label: string }[] = [
  { id: 'scene', label: '场景' },
  { id: 'tree', label: '树' },
  { id: 'orn', label: '挂饰' },
  { id: 'sock', label: '袜子' },
  { id: 'msg', label: '祝福' },
  { id: 'music', label: '音乐' },
]

const SNOW_OPTIONS: { id: SnowLevel; label: string }[] = [
  { id: 'none', label: '不下' },
  { id: 'light', label: '小雪' },
  { id: 'heavy', label: '大雪' },
]

const TOPPER_OPTIONS: { id: Topper; label: string }[] = [
  { id: 'star', label: '星星' },
  { id: 'angel', label: '天使' },
  { id: 'none', label: '留空' },
]

const GIFT_OPTIONS: { id: GiftKind; label: string }[] = [
  { id: 'text', label: '一段话' },
  { id: 'coupon', label: '兑换券' },
  { id: 'draw', label: '盲盒' },
]

const PLACEHOLDER: Record<GiftKind, string> = {
  text: '写下只给 TA 的一句话，拆开袜子才会看到。',
  coupon: '凭此券可以兑换：\n· 一个随时可以打扰的拥抱\n· 一顿你点菜的火锅\n· 一次说走就走的散步',
  draw: '用英文竖线 | 隔开每一个选项：\n给你一个拥抱|请你喝一杯热可可|陪你看一场电影|你可以许一个愿望',
}

function randomSpot(): { x: number; y: number } {
  const t = Math.random()
  const y = 0.3 + t * 0.5
  const half = (0.38 * (y - 0.138)) / 0.739
  const x = 0.5 + (Math.random() * 2 - 1) * half * 0.66
  return { x, y }
}

export default function Editor({ onPreview }: { onPreview: () => void }) {
  const state = useEditor((s) => s.state)
  const update = useEditor((s) => s.update)
  const addOrnament = useEditor((s) => s.addOrnament)
  const moveOrnament = useEditor((s) => s.moveOrnament)
  const removeOrnament = useEditor((s) => s.removeOrnament)

  const [tab, setTab] = useState<Tab>('scene')
  const [shareOpen, setShareOpen] = useState(false)
  const [url, setUrl] = useState('')

  const setScene = (patch: Partial<typeof state.scene>) =>
    update((s) => ({ ...s, scene: { ...s.scene, ...patch } }))
  const setTree = (patch: Partial<typeof state.tree>) =>
    update((s) => ({ ...s, tree: { ...s.tree, ...patch } }))
  const setStocking = (patch: Partial<typeof state.stocking>) =>
    update((s) => ({ ...s, stocking: { ...s.stocking, ...patch } }))
  const setGift = (patch: Partial<typeof state.stocking.gift>) =>
    update((s) => ({ ...s, stocking: { ...s.stocking, gift: { ...s.stocking.gift, ...patch } } }))
  const setMessage = (patch: Partial<typeof state.message>) =>
    update((s) => ({ ...s, message: { ...s.message, ...patch } }))

  const openShare = () => {
    setUrl(buildShareUrl(useEditor.getState().state))
    setShareOpen(true)
  }

  const scatter = () => {
    const kinds = Object.keys(ORNAMENT_META) as OrnamentKind[]
    for (let i = 0; i < 5; i++) {
      const { x, y } = randomSpot()
      addOrnament(kinds[Math.floor(Math.random() * kinds.length)], x, y)
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">🎄</span>
          <div className="brand-text">
            <h1>种一棵圣诞树</h1>
            <p>
              {SCENE_META.find((s) => s.id === state.scene.bg)?.label} · {state.ornaments.length} 个挂饰
            </p>
          </div>
        </div>
        <div className="top-actions">
          <button className="btn ghost" onClick={onPreview}>
            预览
          </button>
          <button className="btn primary" onClick={openShare}>
            分享
          </button>
        </div>
      </header>

      <main className="stage">
        <div className="stage-inner">
          <Scene scene={state.scene} />
          <Snow level={state.scene.snow} />
          <div className="tree-slot">
            <Tree state={state} mode="edit" onMove={moveOrnament} onRemove={removeOrnament} />
          </div>
        </div>
        <p className="stage-hint">拖动挂饰换个位置 · 双击摘下来</p>
      </main>

      <section className="panel">
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="panel-body">
          {tab === 'scene' && (
            <>
              <div className="field">
                <label>背景</label>
                <div className="thumb-rail">
                  {SCENE_META.map((s) => (
                    <button
                      key={s.id}
                      className={`thumb scene-mini scene-mini-${s.id} ${
                        state.scene.bg === s.id ? 'active' : ''
                      }`}
                      onClick={() => setScene({ bg: s.id as SceneId })}
                    >
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="row">
                <div className="field">
                  <label>落雪</label>
                  <Segmented
                    options={SNOW_OPTIONS}
                    value={state.scene.snow}
                    onChange={(v) => setScene({ snow: v })}
                  />
                </div>
                <div className="field">
                  <label>挂饰配色</label>
                  <div className="palette-rail">
                    {(Object.keys(PALETTE_COLORS) as PaletteId[]).map((p) => {
                      const c = PALETTE_COLORS[p]
                      return (
                        <button
                          key={p}
                          className={`palette ${state.scene.palette === p ? 'active' : ''}`}
                          style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]}, ${c[3]})` }}
                          onClick={() => setScene({ palette: p })}
                          aria-label={p}
                        />
                      )
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'tree' && (
            <>
              <div className="field">
                <label>树的样子</label>
                <div className="chip-rail">
                  {TREE_META.map((t) => (
                    <button
                      key={t.id}
                      className={`chip ${state.tree.style === t.id ? 'active' : ''}`}
                      onClick={() => setTree({ style: t.id as TreeStyle })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="row">
                <div className="field">
                  <label>树顶</label>
                  <Segmented
                    options={TOPPER_OPTIONS}
                    value={state.tree.topper}
                    onChange={(v) => setTree({ topper: v })}
                  />
                </div>
                <div className="field grow">
                  <label>大小</label>
                  <input
                    type="range"
                    min={0.82}
                    max={1.12}
                    step={0.01}
                    value={state.tree.size}
                    onChange={(e) => setTree({ size: Number(e.target.value) })}
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'orn' && (
            <>
              <div className="field">
                <label>点一下，挂上去</label>
                <div className="orn-grid">
                  {(Object.keys(ORNAMENT_META) as OrnamentKind[]).map((kind) => (
                    <button
                      key={kind}
                      className="orn-btn"
                      onClick={() => {
                        const { x, y } = randomSpot()
                        addOrnament(kind, x, y)
                      }}
                    >
                      <OrnamentIcon kind={kind} color={ORNAMENT_META[kind].color} />
                      <span>{ORNAMENT_META[kind].label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="row between">
                <p className="muted">已挂 {state.ornaments.length} 个，拖动可以挪位置。</p>
                <button className="btn small" onClick={scatter}>
                  随机撒一把
                </button>
              </div>
            </>
          )}

          {tab === 'sock' && (
            <>
              <div className="row">
                <div className="field">
                  <label>袜子颜色</label>
                  <div className="chip-rail">
                    {STOCKING_SKINS.map((s) => (
                      <button
                        key={s.id}
                        className={`chip chip-dot ${state.stocking.skin === s.id ? 'active' : ''}`}
                        onClick={() => setStocking({ skin: s.id })}
                      >
                        <i style={{ background: s.body }} />
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="field">
                <label>礼物形式</label>
                <Segmented options={GIFT_OPTIONS} value={state.stocking.gift.kind} onChange={(v) => setGift({ kind: v })} />
              </div>
              <div className="field">
                <label>礼物标题</label>
                <input
                  className="input"
                  value={state.stocking.gift.title}
                  maxLength={24}
                  placeholder="比如：圣诞快乐，先拆袜子"
                  onChange={(e) => setGift({ title: e.target.value })}
                />
              </div>
              <div className="field">
                <label>袜子里的内容</label>
                <textarea
                  className="input area"
                  value={state.stocking.gift.body}
                  placeholder={PLACEHOLDER[state.stocking.gift.kind]}
                  onChange={(e) => setGift({ body: e.target.value })}
                />
              </div>
            </>
          )}

          {tab === 'msg' && (
            <>
              <div className="row">
                <div className="field">
                  <label>送给</label>
                  <input
                    className="input"
                    value={state.message.to}
                    maxLength={16}
                    placeholder="TA 的名字"
                    onChange={(e) => setMessage({ to: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>署名</label>
                  <input
                    className="input"
                    value={state.message.from}
                    maxLength={16}
                    placeholder="你的名字"
                    onChange={(e) => setMessage({ from: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>写在树上的话</label>
                <textarea
                  className="input area"
                  value={state.message.text}
                  maxLength={120}
                  placeholder="一句话，让 TA 打开就想笑。"
                  onChange={(e) => setMessage({ text: e.target.value })}
                />
              </div>
            </>
          )}

          {tab === 'music' && (
            <>
              <div className="music-list">
                {MUSIC_META.map((m) => (
                  <button
                    key={m.id}
                    className={`music-row ${state.music === m.id ? 'active' : ''}`}
                    onClick={() => update((s) => ({ ...s, music: m.id as MusicId }))}
                  >
                    <span className="music-note">♪</span>
                    <span className="music-label">{m.label}</span>
                    {state.music === m.id && <span className="music-check">播放</span>}
                  </button>
                ))}
              </div>
              <div className="row between">
                <p className="muted">
                  {state.music === 'none' ? '对方打开时不会出声。' : '对方点开链接后，点一下音乐按钮才会播放。'}
                </p>
                {state.music !== 'none' && (
                  <button
                    className="btn small"
                    onClick={() => {
                      music.play(state.music)
                      window.setTimeout(() => music.stop(), 7000)
                    }}
                  >
                    试听 7 秒
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      <ShareSheet open={shareOpen} url={url} onClose={() => setShareOpen(false)} />
    </div>
  )
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button
          key={o.id}
          className={value === o.id ? 'active' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}