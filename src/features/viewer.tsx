import { useEffect, useMemo, useRef, useState } from 'react'
import type { TreeState } from '../state/schema'
import Tree from '../render/tree'
import { Scene } from '../render/scene'
import Snow from '../render/snow'
import Stocking from '../render/stocking'
import { music } from '../lib/music'

interface Props {
  state: TreeState
  preview?: boolean
  onClose?: () => void
  onPlant?: () => void
}

export default function Viewer({ state, preview, onClose, onPlant }: Props) {
  const [typed, setTyped] = useState(0)
  const [opened, setOpened] = useState(false)
  const [giftOpen, setGiftOpen] = useState(false)
  const [pick, setPick] = useState('')
  const [playing, setPlaying] = useState(false)
  const started = useRef(false)

  const text = state.message.text || '圣诞快乐！愿这棵树，替我把一整年的好运都挂在你身上。'

  useEffect(() => {
    setTyped(0)
    let interval = 0
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        setTyped((n) => {
          if (n >= text.length) {
            window.clearInterval(interval)
            return n
          }
          return n + 1
        })
      }, 52)
    }, 900)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(interval)
    }
  }, [text])

  useEffect(() => {
    return () => {
      music.stop()
    }
  }, [])

  const drawOptions = useMemo(
    () => state.stocking.gift.body.split('|').map((s) => s.trim()).filter(Boolean),
    [state.stocking.gift.body],
  )

  const toggleMusic = () => {
    if (state.music === 'none') return
    if (playing) {
      music.stop()
      setPlaying(false)
    } else {
      music.play(state.music)
      setPlaying(true)
    }
  }

  const openGift = () => {
    const gift = state.stocking.gift
    if (gift.kind === 'draw' && drawOptions.length > 0) {
      setPick(drawOptions[Math.floor(Math.random() * drawOptions.length)])
    }
    setOpened(true)
    setGiftOpen(true)
    music.chime()
  }

  const finishedTyping = typed >= text.length

  return (
    <div className={`viewer ${preview ? 'viewer-preview' : ''}`}>
      <div className="viewer-bg">
        <Scene scene={state.scene} />
        <Snow level={state.scene.snow} />
      </div>

      {state.music !== 'none' && (
        <button
          className={`music-toggle ${playing ? 'on' : ''}`}
          onClick={toggleMusic}
          aria-label={playing ? '关闭音乐' : '播放音乐'}
        >
          {playing ? '♫' : '♪'}
        </button>
      )}

      <div className="viewer-msg">
        <p className="msg-to">
          送给 <b>{state.message.to || '你'}</b>
        </p>
        <p className="msg-text">
          {text.slice(0, typed)}
          {!finishedTyping && <span className="caret" />}
        </p>
        {finishedTyping && state.message.from && <p className="msg-from">—— {state.message.from}</p>}
      </div>

      <div className="viewer-tree">
        <Tree state={state} mode="view" entrance />
      </div>

      <div className="viewer-foot">
        <p className="sock-hint">{opened ? '礼物已经拆开啦' : '点一下圣诞袜，有东西掉出来'}</p>
        <Stocking stocking={state.stocking} interactive onClick={openGift} opened={opened} />
      </div>

      <div className="viewer-cta">
        {preview ? (
          <button className="btn ghost light" onClick={onClose}>
            回到编辑
          </button>
        ) : (
          <button className="btn ghost light" onClick={onPlant}>
            我也要种一棵
          </button>
        )}
      </div>

      {giftOpen && (
        <div className="modal-mask dark" onClick={() => setGiftOpen(false)}>
          <div className="gift-card" onClick={(e) => e.stopPropagation()}>
            <div className="gift-ribbon" />
            <p className="gift-kicker">
              {state.stocking.gift.kind === 'coupon' ? '一张兑换券' : state.stocking.gift.kind === 'draw' ? '盲盒开了' : '袜子里的礼物'}
            </p>
            <h2 className="gift-title">{state.stocking.gift.title || '圣诞快乐'}</h2>
            {state.stocking.gift.kind === 'coupon' ? (
              <div className="coupon">
                <p>{state.stocking.gift.body || '凭此券，可以兑换一次拥抱。'}</p>
                <span className="coupon-stub">NO.1225</span>
              </div>
            ) : (
              <p className="gift-body">{state.stocking.gift.kind === 'draw' ? pick : state.stocking.gift.body}</p>
            )}
            <button className="btn primary" onClick={() => setGiftOpen(false)}>
              收下啦
            </button>
          </div>
        </div>
      )}
    </div>
  )
}