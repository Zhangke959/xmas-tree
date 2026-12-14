import { useEffect, useState } from 'react';

type Props = {
  to: string;
  from: string;
  text: string;
  /** Called the moment the receiver accepts the letter; the tree starts then. */
  onAccept: () => void;
};

const FALLBACK = '祝你度过一个温柔的圣诞夜，愿这一年的好运都落在你身上。';

/** A tiny five-petal blossom printed on the envelope. */
function Flower({ className }: { className: string }) {
  return (
    <span className={`flower ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <i key={index} className="petal" />
      ))}
      <i className="core" />
    </span>
  );
}

/**
 * The receiver's first screen: a sealed pink envelope with a heart clasp and two
 * little wings, then the letter sliding out of it, then the "accept" pill that
 * finally hands over to the tree animation.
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
          <Flower className="f1" />
          <Flower className="f2" />
          <Flower className="f3" />
          <Flower className="f4" />
          <Flower className="f5" />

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

      {open ? (
        <button type="button" className="accept" onClick={accept}>
          收下这份心意 ~
        </button>
      ) : (
        <p className="reveal-hint">轻点爱心拆开</p>
      )}
    </section>
  );
}
