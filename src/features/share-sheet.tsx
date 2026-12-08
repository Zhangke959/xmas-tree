import { useEffect, useRef, useState } from 'react'
import type { TreeState } from '../state/schema'
import { copyText, drawQr } from '../lib/share'
import { buildPoster } from '../lib/poster'

interface Props {
  open: boolean
  url: string
  state: TreeState
  /** 从 3D 场景拍一张透明底 PNG（dataURL） */
  captureTree?: () => string
  onClose: () => void
}

export default function ShareSheet({ open, url, state, captureTree, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [copied, setCopied] = useState(false)
  const [poster, setPoster] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    setCopied(false)
    setFailed(false)
    const canvas = canvasRef.current
    if (!canvas) return
    drawQr(canvas, url).catch(() => undefined)
  }, [open, url])

  useEffect(() => {
    if (!open) setPoster(null)
  }, [open])

  if (!open) return null

  const copy = async () => {
    const ok = await copyText(url)
    setCopied(ok)
    if (ok) window.setTimeout(() => setCopied(false), 1800)
  }

  const systemShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: '送你一棵圣诞树', text: '有一棵圣诞树想给你看 🎄', url })
        return
      }
    } catch {
      /* 用户取消 */
    }
    void copy()
  }

  const makePoster = async () => {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const tree = captureTree?.() ?? ''
      const data = await buildPoster({ state, tree, url })
      setPoster(data)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="modal-mask" onClick={onClose}>
        <div className="share-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="分享">
          <div className="share-head">
            <div>
              <h3>把树送出去</h3>
              <p className="muted">链接和二维码里，装着一整棵会发光的圣诞树。</p>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="关闭">
              ✕
            </button>
          </div>

          <div className="qr-card">
            <canvas ref={canvasRef} />
          </div>

          <div className="link-box">
            <span className="link-text">{url}</span>
            <button className="btn small" onClick={copy}>
              {copied ? '已复制' : '复制链接'}
            </button>
          </div>

          <button className="btn primary wide" onClick={makePoster} disabled={busy}>
            {busy ? '正在生成海报…' : poster ? '重新生成海报' : '生成分享海报'}
          </button>
          {failed && <p className="poster-error">海报没生成出来，可以先复制链接发出去。</p>}

          <button className="btn wide ghost-share" onClick={systemShare}>
            用系统分享发出去
          </button>

          <p className="tip">
            海报是 1080×1920 的竖图，适合发朋友圈和群聊；TA 打开后是只读的收礼页，可以看树、听音乐、保存海报。
            微信/QQ 里若链接被折叠，让 TA 复制到浏览器打开，或直接发二维码截图。
          </p>
        </div>
      </div>

      {poster && (
        <div className="poster-mask" onClick={() => setPoster(null)}>
          <div className="poster-wrap" onClick={(e) => e.stopPropagation()}>
            <img className="poster-img" src={poster} alt="圣诞树分享海报" />
            <div className="poster-actions">
              <a className="btn btn-primary" href={poster} download="christmas-tree.jpg">
                保存海报
              </a>
              <button className="btn btn-ghost" onClick={() => setPoster(null)}>
                返回
              </button>
            </div>
            <p className="poster-tip">手机上长按图片即可保存到相册；电脑上点「保存海报」。</p>
          </div>
        </div>
      )}
    </>
  )
}