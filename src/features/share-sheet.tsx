import { useEffect, useRef, useState } from 'react'
import { copyText, drawQr } from '../lib/share'

interface Props {
  open: boolean
  url: string
  onClose: () => void
}

export default function ShareSheet({ open, url, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    setCopied(false)
    const canvas = canvasRef.current
    if (!canvas) return
    drawQr(canvas, url).catch(() => undefined)
  }, [open, url])

  if (!open) return null

  const copy = async () => {
    const ok = await copyText(url)
    setCopied(ok)
    if (ok) window.setTimeout(() => setCopied(false), 1800)
  }

  const systemShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: '送你一棵圣诞树', text: '有一棵圣诞树在等你拆礼物 🎄', url })
        return
      }
    } catch {
      /* 用户取消 */
    }
    void copy()
  }

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="share-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="分享">
        <div className="share-head">
          <div>
            <h3>把树送出去</h3>
            <p className="muted">链接和二维码里，装着这棵树和袜子里的惊喜。</p>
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

        <button className="btn primary wide" onClick={systemShare}>
          用系统分享发出去
        </button>

        <p className="tip">
          TA 打开后是只读的收礼页：只能看树、拆礼物，不会看到制作入口。微信/QQ 里收到链接先复制，
          粘贴到聊天框发送；若被折叠，让 TA 复制到浏览器打开，或直接发二维码截图。
        </p>
      </div>
    </div>
  )
}