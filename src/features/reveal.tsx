import { useEffect, useRef, useState } from 'react';

type Props = {
  to: string;
  from: string;
  text: string;
  /** Called the moment the receiver accepts the letter; the tree starts then. */
  onAccept: () => void;
};

const FALLBACK = '祝你度过一个温柔的圣诞夜，愿这一年的好运都落在你身上。';

// a five-point star and a four-point sparkle, both on the unit circle
const STAR =
  'M0,-1 L0.2245,-0.309 L0.951,-0.309 L0.363,0.118 L0.588,0.809 L0,0.382 L-0.588,0.809 L-0.363,0.118 L-0.951,-0.309 L-0.2245,-0.309 Z';
const SPARK =
  'M0,-1 C0.08,-0.16 0.16,-0.08 1,0 C0.16,0.08 0.08,0.16 0,1 C-0.08,0.16 -0.16,0.08 -1,0 C-0.16,-0.08 -0.08,-0.16 0,-1 Z';

const GOLD = '#e3ad55';
const ROSE = '#f09ab7';
const CRIMSON = '#d4556f';
const CREAM = '#fffdf7';

type Spark = { x: number; y: number; r: number; fill: string; kind?: 'star' | 'spark' | 'dot' };

/** Scattered over the envelope face: the side wedges and the pocket. */
const STARS: Spark[] = [
  { x: 28, y: 54, r: 4.4, fill: GOLD, kind: 'spark' },
  { x: 57, y: 78, r: 3.2, fill: ROSE },
  { x: 92, y: 104, r: 2.6, fill: CREAM },
  { x: 16, y: 98, r: 1.5, fill: ROSE, kind: 'dot' },
  { x: 273, y: 52, r: 3.6, fill: ROSE },
  { x: 241, y: 79, r: 4.2, fill: GOLD, kind: 'spark' },
  { x: 209, y: 101, r: 2.6, fill: CRIMSON },
  { x: 286, y: 99, r: 1.4, fill: CREAM, kind: 'dot' },
  { x: 34, y: 138, r: 3.6, fill: GOLD },
  { x: 60, y: 163, r: 3.1, fill: ROSE, kind: 'spark' },
  { x: 90, y: 177, r: 1.4, fill: CRIMSON, kind: 'dot' },
  { x: 234, y: 149, r: 3.3, fill: CRIMSON },
  { x: 258, y: 169, r: 3.8, fill: GOLD, kind: 'spark' },
  { x: 281, y: 141, r: 2.5, fill: CREAM },
  { x: 205, y: 177, r: 1.4, fill: ROSE, kind: 'dot' },
  { x: 150, y: 181, r: 2.4, fill: GOLD, kind: 'spark' },
  { x: 12, y: 150, r: 2.8, fill: GOLD, kind: 'spark' },
  { x: 106, y: 158, r: 2.2, fill: GOLD },
  { x: 196, y: 133, r: 1.3, fill: CREAM, kind: 'dot' },
  { x: 272, y: 176, r: 3.1, fill: ROSE },
  { x: 74, y: 122, r: 1.3, fill: CRIMSON, kind: 'dot' },
  { x: 226, y: 120, r: 1.3, fill: GOLD, kind: 'dot' },
  { x: 22, y: 172, r: 2.6, fill: ROSE },
  { x: 118, y: 148, r: 1.2, fill: CREAM, kind: 'dot' },
  { x: 168, y: 168, r: 2.4, fill: GOLD, kind: 'spark' },
  { x: 250, y: 158, r: 2.2, fill: ROSE },
  { x: 62, y: 146, r: 1.3, fill: GOLD, kind: 'dot' },
  { x: 292, y: 168, r: 2.2, fill: CREAM },
];

function StarField() {
  return (
    <g className="env-stars">
      {STARS.map((star, index) => {
        if (star.kind === 'dot') {
          return <circle key={index} cx={star.x} cy={star.y} r={star.r * 0.7} fill={star.fill} opacity=".85" />;
        }
        return (
          <path
            key={index}
            d={star.kind === 'spark' ? SPARK : STAR}
            transform={`translate(${star.x} ${star.y}) scale(${star.r})`}
            fill={star.fill}
            opacity={star.kind === 'spark' ? 0.9 : 0.8}
          />
        );
      })}
    </g>
  );
}

export function Reveal({ to, from, text, onAccept }: Props) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const body = (text.trim() || FALLBACK).trim();
  const name = to.trim();
  const sender = from.trim();
  // A long wish shrinks a step or two so it still fits the fixed-size sheet.
  const denseClass = body.length > 60 ? ' is-dense' : body.length > 42 ? ' is-tight' : '';
  // Past a paragraph the sheet trades its ruled-paper look for usable room.
  const longBody = body.length > 120;

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setGone(true), 620);
    return () => window.clearTimeout(id);
  }, [leaving]);

  // Shrink the wish until the whole sheet fits: the paper is a fixed size, so
  // long messages used to get their last line clipped.
  useEffect(() => {
    if (!open) return;
    const paper = paperRef.current;
    const bodyEl = bodyRef.current;
    if (!paper || !bodyEl) return;
    const sizes = [15, 14, 13, 12, 11, 10];
    let index = 0;
    bodyEl.style.fontSize = '';
    bodyEl.style.lineHeight = '';
    const id = window.requestAnimationFrame(() => {
      while (bodyEl.scrollHeight > bodyEl.clientHeight + 1 && index < sizes.length - 1) {
        index += 1;
        const size = sizes[index];
        bodyEl.style.fontSize = size + 'px';
        // Tighter leading as the text shrinks, otherwise a long wish never fits.
        const leading = size >= 14 ? 1.9 : size >= 12 ? 1.72 : 1.6;
        bodyEl.style.lineHeight = Math.round(size * leading) + 'px';
      }
      // Last resort: never clip a wish — let the sheet scroll instead.
      bodyEl.style.overflowY = bodyEl.scrollHeight > bodyEl.clientHeight + 1 ? 'auto' : 'hidden';
    });
    return () => window.cancelAnimationFrame(id);
  }, [open, body]);

  if (gone) return null;

  const accept = () => {
    if (leaving) return;
    setLeaving(true);
    onAccept();
  };

  const openEnvelope = () => setOpen(true);

  return (
    <section
      className={`reveal${open ? ' is-open' : ''}${leaving ? ' is-leaving' : ''}`}
      aria-label="祝福信封"
    >
      <p className="reveal-top">有一封信在等你</p>

      <div className="reveal-stack">
        <article className="letter" aria-hidden={!open} aria-live="polite">
          <div className={longBody ? 'letter-paper is-long' : 'letter-paper'} ref={paperRef}>
            <p className="letter-to">{name ? `致 ${name}` : '致 你'}</p>
            <p className={'letter-body' + denseClass} ref={bodyRef}>
              {body}
            </p>
            <div className="letter-foot">
              <span className="letter-stamp" aria-hidden="true">
                ❄
              </span>
              {sender ? <p className="letter-from">—— {sender}</p> : null}
            </div>
          </div>
        </article>

        <div
          className="envelope"
          role="button"
          tabIndex={open ? -1 : 0}
          aria-label="打开信封"
          aria-hidden={open}
          onClick={openEnvelope}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              openEnvelope();
            }
          }}
        >
          <svg className="env-svg" viewBox="0 0 300 186" aria-hidden="true">
            <defs>
              <pattern id="envGingham" width="16" height="16" patternUnits="userSpaceOnUse">
                <rect width="16" height="16" fill="#ffadc9" />
                <rect x="8" width="8" height="16" fill="#ffffff" opacity=".6" />
                <rect y="8" width="16" height="8" fill="#ffffff" opacity=".6" />
              </pattern>
              <pattern id="envLaceH" width="16" height="7" patternUnits="userSpaceOnUse">
                <rect width="16" height="3" fill="#fffdf7" />
                <circle cx="4" cy="3.9" r="3" fill="#fffdf7" />
                <circle cx="12" cy="3.9" r="3" fill="#fffdf7" />
                <circle cx="4" cy="1.8" r=".8" fill="#f6a4bf" />
                <circle cx="12" cy="1.8" r=".8" fill="#f6a4bf" />
              </pattern>
              <linearGradient id="envBody" x1="0" y1="0" x2=".4" y2="1">
                <stop offset="0" stopColor="#fff5f9" />
                <stop offset=".55" stopColor="#ffdcea" />
                <stop offset="1" stopColor="#ffc6da" />
              </linearGradient>
              <linearGradient id="envPocket" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff8fc" />
                <stop offset=".58" stopColor="#ffd9e8" />
                <stop offset="1" stopColor="#ffbfd6" />
              </linearGradient>
              <linearGradient id="envFoldShade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d97aa2" stopOpacity=".22" />
                <stop offset="1" stopColor="#d97aa2" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="envSeal" x1="0" y1="0" x2=".9" y2="1">
                <stop offset="0" stopColor="#ffc0d6" />
                <stop offset=".48" stopColor="#f7779f" />
                <stop offset="1" stopColor="#d7436f" />
              </linearGradient>
              <clipPath id="envClip">
                <rect width="300" height="186" rx="11" />
              </clipPath>
            </defs>

            <g clipPath="url(#envClip)">
              <rect width="300" height="186" fill="url(#envBody)" />
              <rect
                x="8.5"
                y="8.5"
                width="283"
                height="169"
                rx="7"
                fill="none"
                stroke="#f2a7c3"
                strokeWidth="1.1"
                strokeDasharray="3 3.4"
                opacity=".55"
              />
              <path d="M0 186 L0 96.7 L150 137.6 L300 96.7 L300 186 Z" fill="url(#envPocket)" />
              <path d="M0 186 L150 118 M300 186 L150 118" stroke="#f5bcd2" strokeWidth="1.4" strokeLinecap="round" opacity=".75" />
              <path d="M0 96.7 L150 137.6 L300 96.7 L300 118 L150 159 L0 118 Z" fill="url(#envFoldShade)" />
              <path d="M0 96.7 L150 137.6 L300 96.7" fill="none" stroke="#f6c4d8" strokeWidth="1.2" />
              <path
                d="M0 96.9 L150 137.9 L300 96.9 L300 100.4 L150 141.4 L0 100.4 Z"
                fill="#fff7fb"
                opacity=".8"
              />
              <StarField />
            </g>
          </svg>

          <svg className="env-flap" viewBox="0 0 300 120" aria-hidden="true">
            <path d="M0 0 L300 0 L150 120 Z" fill="url(#envGingham)" />
            <path d="M0 0 L150 120 L300 0" fill="none" stroke="#e085a4" strokeOpacity=".22" strokeWidth="2.4" />
            <path d={STAR} transform="translate(70 34) scale(3.2)" fill={CREAM} opacity=".95" />
            <path d={SPARK} transform="translate(236 70) scale(3.4)" fill={CREAM} opacity=".9" />
            <path d={STAR} transform="translate(150 58) scale(2.2)" fill={GOLD} opacity=".8" />
            <rect x="-6" y="-6" width="212" height="9" fill="url(#envLaceH)" transform="rotate(38.66)" />
            <g transform="translate(300 0) scale(-1 1)">
              <path d={STAR} transform="translate(70 34) scale(3.2)" fill={CREAM} opacity=".95" />
              <path d={SPARK} transform="translate(236 70) scale(3.4)" fill={CREAM} opacity=".9" />
              <rect x="-6" y="-6" width="212" height="9" fill="url(#envLaceH)" transform="rotate(38.66)" />
            </g>
          </svg>

          <span className="env-to">{name ? `致 ${name}` : '致 你'}</span>
          <span className="env-seal" aria-hidden="true">
            <svg className="env-heart" viewBox="0 0 34 31" focusable="false">
              <path
                d="M17 29.6S1.5 20.2 1.5 10.6A8.5 8.5 0 0 1 17 5.4 8.5 8.5 0 0 1 32.5 10.6C32.5 20.2 17 29.6 17 29.6Z"
                fill="url(#envSeal)"
                stroke="#ffd9e4"
                strokeWidth="1"
              />
              <ellipse
                cx="11.4"
                cy="9.8"
                rx="4.2"
                ry="2.3"
                transform="rotate(-28 11.4 9.8)"
                fill="#ffffff"
                opacity=".5"
              />
              <path
                d="M22.6 8.4c2.3 1 3.9 2.9 4.2 5.4"
                stroke="#ffd9d2"
                strokeWidth="1"
                strokeLinecap="round"
                fill="none"
                opacity=".45"
              />
            </svg>
          </span>
        </div>
      </div>

      <div className="reveal-slot">
        {open ? (
          <button type="button" className="accept" onClick={accept}>
            收下这份心意 ~
          </button>
        ) : null}
      </div>
    </section>
  );
}
