import { drawQr } from './share';

const WIDTH = 1080;
const HEIGHT = 1920;

export type PosterInput = {
  to: string;
  from: string;
  text: string;
  /** Stage snapshot as a data URL. */
  image: string;
  url: string;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image'));
    image.src = src;
  });
}

function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const char of paragraph) {
      const next = line + char;
      if (context.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

/**
 * 1080x1920 story poster: the frozen scene on top, the wish and a QR code below.
 * Everything is drawn on one canvas so saving is a single toDataURL call.
 */
export async function buildPoster({ to, from, text, image, url }: PosterInput): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');

  context.fillStyle = '#04070e';
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const sceneHeight = 1500;
  const source = await loadImage(image);
  // Crop to the band the tree occupies (16%..80%) so the tree fills the poster
  // instead of sitting small inside a mostly empty sky.
  const cropStart = source.height * 0.16;
  const crop = source.height * 0.64;
  const scale = Math.max(WIDTH / source.width, sceneHeight / crop);
  const drawWidth = source.width * scale;
  const drawHeight = crop * scale;
  context.drawImage(
    source,
    0,
    cropStart,
    source.width,
    crop,
    (WIDTH - drawWidth) / 2,
    0,
    drawWidth,
    drawHeight,
  );

  const fade = context.createLinearGradient(0, 1120, 0, sceneHeight);
  fade.addColorStop(0, 'rgba(4, 7, 14, 0)');
  fade.addColorStop(0.55, 'rgba(4, 7, 14, .72)');
  fade.addColorStop(1, 'rgba(4, 7, 14, 1)');
  context.fillStyle = fade;
  context.fillRect(0, 1120, WIDTH, sceneHeight - 1120);

  const body = text.trim();
  context.textBaseline = 'top';

  let cursor = 1600;
  if (to.trim()) {
    context.fillStyle = 'rgba(198, 219, 247, .78)';
    context.font = '400 40px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
    context.fillText(`致 ${to.trim()}`, 88, cursor);
    cursor += 74;
  }

  if (body) {
    context.fillStyle = '#eef4ff';
    context.font = '400 40px "Songti SC", "Noto Serif SC", serif';
    const lines = wrap(context, body, 620).slice(0, 5);
    lines.forEach((line, index) => {
      context.fillText(line, 88, cursor + index * 62);
    });
    cursor += lines.length * 62 + 34;
  }

  if (from.trim()) {
    context.fillStyle = 'rgba(190, 212, 242, .62)';
    context.font = '400 34px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
    context.fillText(`—— ${from.trim()}`, 88, cursor);
  }

  const qrSize = 196;
  const qrX = WIDTH - 88 - qrSize - 24;
  const qrY = 1580;
  context.fillStyle = 'rgba(255, 255, 255, .94)';
  roundRect(context, qrX - 20, qrY - 20, qrSize + 40, qrSize + 40, 26);
  context.fill();

  const qr = document.createElement('canvas');
  await drawQr(qr, url);
  context.drawImage(qr, qrX, qrY, qrSize, qrSize);

  context.fillStyle = 'rgba(190, 212, 242, .5)';
  context.font = '400 26px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  context.fillText('长按识别 · 收下这棵树', 88, 1830);

  return canvas.toDataURL('image/jpeg', 0.92);
}
