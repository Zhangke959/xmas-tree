import QRCode from 'qrcode'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

export async function drawQr(canvas: HTMLCanvasElement, url: string): Promise<void> {
  await QRCode.toCanvas(canvas, url, {
    width: 480,
    margin: 1,
    errorCorrectionLevel: 'L',
    color: { dark: '#0b1220', light: '#ffffff' },
  })
  // qrcode 会写死内联宽高，交回给 CSS 控制，避免小屏溢出
  canvas.style.width = ''
  canvas.style.height = ''
}
