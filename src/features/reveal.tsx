import { useEffect, useState } from 'react';

type Props = {
  to: string;
  from: string;
  text: string;
  /** Called the moment the receiver accepts the letter; the tree starts then. */
  onAccept: () => void;
};

const FALLBACK = '祝你度过一个温柔的圣诞夜，愿这一年的好运都落在你身上。';

/** A small blossom: five outer petals, five inner petals, a golden core. */
function Flower({ className }: { className: string }) {
  return (
    <span className={`flower ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <i
          key={`outer-${index}`}
          className="petal"
          style={{ transform: `rotate(${index * 72}deg) translateY(-8px)` }}
        />
      ))}
      {[0, 1, 2, 3, 4].map((index) => (
        <i
          key={`inner-${index}`}
          className="inner"
          style={{ transform: `rotate(${index * 72 + 36}deg) translateY(-4.5px)` }}
        />
      ))}
      <i className="core" />
    </span>
  );
}

/** Blue butterfly printed on the envelope; the head points to the upper left. */
function Butterfly() {
  return (
    <span className="butterfly" aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <defs>
          <linearGradient id="bflyWing" x1="0" y1="0" x2=".35" y2="1">
            <stop offset="0" stopColor="#d8edff" />
            <stop offset=".45" stopColor="#5fa6ea" />
            <stop offset="1" stopColor="#1d4f9c" />
          </linearGradient>
          <linearGradient id="bflyBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ec0f2" />
            <stop offset="1" stopColor="#173a6b" />
          </linearGradient>
        </defs>
        <path d="M30 24C21 8 6 9 4.5 21.5 3 33 13 39.5 29 37.5Z" fill="url(#bflyWing)" stroke="#f4faff" strokeOpacity=".35" strokeWidth=".7" />
        <path d="M29 40C20 38.5 11 45 13.5 53.5 16 61.5 27 59 31 50Z" fill="url(#bflyWing)" stroke="#f4faff" strokeOpacity=".3" strokeWidth=".7" />
        <g transform="translate(64 0) scale(-1 1)">
          <path d="M30 24C21 8 6 9 4.5 21.5 3 33 13 39.5 29 37.5Z" fill="url(#bflyWing)" stroke="#f4faff" strokeOpacity=".35" strokeWidth=".7" />
          <path d="M29 40C20 38.5 11 45 13.5 53.5 16 61.5 27 59 31 50Z" fill="url(#bflyWing)" stroke="#f4faff" strokeOpacity=".3" strokeWidth=".7" />
        </g>
        <path d="M30 26C22 18 14 17 9 20" stroke="#f4faff" strokeWidth="1.1" fill="none" opacity=".55" />
        <path d="M34 26C42 18 50 17 55 20" stroke="#f4faff" strokeWidth="1.1" fill="none" opacity=".55" />
        <circle cx="15" cy="22" r="3.4" fill="#eaf6ff" opacity=".72" />
        <circle cx="17.5" cy="50" r="2.3" fill="#eaf6ff" opacity=".55" />
        <circle cx="49" cy="22" r="3.4" fill="#eaf6ff" opacity=".72" />
        <circle cx="46.5" cy="50" r="2.3" fill="#eaf6ff" opacity=".55" />
        <path
          d="M32 18c2.2 0 3.3 2.2 3 5.6-.4 5.6-2.2 10.8-3 13.8-.8-3-2.6-8.2-3-13.8-.3-3.4.8-5.6 3-5.6Z"
          fill="url(#bflyBody)"
        />
        <circle cx="32" cy="13.6" r="3.4" fill="#2a5da0" />
        <circle cx="31" cy="12.6" r="1.2" fill="#dcefff" opacity=".9" />
        <path d="M30.4 10.8C27.6 7 25 5.4 22.2 5.6" stroke="#2a5da0" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <path d="M33.6 10.8C36.4 7 39 5.4 41.8 5.6" stroke="#2a5da0" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <circle cx="22.2" cy="5.6" r=".9" fill="#2a5da0" />
        <circle cx="41.8" cy="5.6" r=".9" fill="#2a5da0" />
      </svg>
    </span>
  );
}

/** Golden bear stamped at the lower right corner. */
function Bear() {
  return (
    <span className="bear" aria-hidden="true">
      <svg viewBox="0 0 64 64" focusable="false">
        <defs>
          <radialGradient id="bearFur" cx="38%" cy="28%" r="80%">
            <stop offset="0" stopColor="#ffeec2" />
            <stop offset=".55" stopColor="#efb751" />
            <stop offset="1" stopColor="#c98a26" />
          </radialGradient>
        </defs>
        <circle cx="16" cy="19" r="9.4" fill="#d99a35" />
        <circle cx="48" cy="19" r="9.4" fill="#d99a35" />
        <circle cx="16" cy="19" r="4.6" fill="#ffe6b0" />
        <circle cx="48" cy="19" r="4.6" fill="#ffe6b0" />
        <ellipse cx="32" cy="36" rx="20.5" ry="18.5" fill="url(#bearFur)" />
        <ellipse cx="32" cy="43" rx="11.5" ry="8.2" fill="#fff1cf" />
        <ellipse cx="24" cy="32.5" rx="2.6" ry="3" fill="#4a3211" />
        <ellipse cx="40" cy="32.5" rx="2.6" ry="3" fill="#4a3211" />
        <circle cx="23.2" cy="31.5" r=".9" fill="#fff" opacity=".8" />
        <circle cx="39.2" cy="31.5" r=".9" fill="#fff" opacity=".8" />
        <path d="M28.6 39.4h6.8l-3.4 4.2Z" fill="#7a4f18" />
        <path
          d="M32 43.6v2.2M32 45.8c-1.8 2-4.4 1.9-5.6.2M32 45.8c1.8 2 4.4 1.9 5.6.2"
          stroke="#8a5a1c"
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="19.5" cy="41" rx="3.6" ry="2.2" fill="#ffb3a0" opacity=".38" />
        <ellipse cx="44.5" cy="41" rx="3.6" ry="2.2" fill="#ffb3a0" opacity=".38" />
      </svg>
    </span>
  );
}

/**
 * The receiver's first screen: a sealed pink envelope with a heart clasp, then
 * the letter filling it, then the "accept" pill that finally hands over to the
 * tree animation.
 */
export function Reveal({ to, from, text, onAccept }: Props) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const body = (text.trim() || FALLBACK).trim();
  const name = to.trim();
  const sender = from.trim();
  // A long wish shrinks a step or two so it still fits the fixed-size sheet.
  const denseClass = body.length > 60 ? ' is-dense' : body.length > 42 ? ' is-tight' : '';

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setGone(true), 620);
    return () => window.clearTimeout(id);
  }, [leaving]);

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
          <div className="letter-paper floral">
            <p className="letter-to">{name ? `致 ${name}` : '致 你'}</p>
            <p className={'letter-body' + denseClass}>{body}</p>
            {sender ? <p className="letter-from">—— {sender}</p> : null}
            <span className="letter-stamp" aria-hidden="true">
              ❄
            </span>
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
          <Butterfly />
          <Flower className="f2" />
          <Flower className="f3" />
          <Bear />

          <span className="env-back" aria-hidden="true" />
          <span className="env-pocket" aria-hidden="true" />
          <span className="env-flap" aria-hidden="true" />
          <span className="env-to">{name ? `致 ${name}` : '致 你'}</span>
          <span className="env-seal" aria-hidden="true">
            <svg className="env-heart" viewBox="0 0 34 31" focusable="false">
              <defs>
                <linearGradient id="envHeartFill" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ffc0d6" />
                  <stop offset=".48" stopColor="#f7779f" />
                  <stop offset="1" stopColor="#d7436f" />
                </linearGradient>
              </defs>
              <path
                d="M17 29.6S1.5 20.2 1.5 10.6A8.5 8.5 0 0 1 17 5.4 8.5 8.5 0 0 1 32.5 10.6C32.5 20.2 17 29.6 17 29.6Z"
                fill="url(#envHeartFill)"
              />
              <ellipse
                cx="11.6"
                cy="9.4"
                rx="4.4"
                ry="2.5"
                transform="rotate(-26 11.6 9.4)"
                fill="#fff"
                opacity=".52"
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
