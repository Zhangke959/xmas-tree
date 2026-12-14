import { useEffect, useState } from 'react';

type Props = {
  to: string;
  from: string;
  text: string;
  /** Called the moment the receiver accepts the letter; the tree starts then. */
  onAccept: () => void;
};

const FALLBACK = '祝你度过一个温柔的圣诞夜，愿这一年的好运都落在你身上。';

/**
 * The receiver's first screen: a sealed envelope, then the letter, then the
 * "accept" pill that finally hands over to the tree animation.
 */
export function Reveal({ to, from, text, onAccept }: Props) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const body = (text.trim() || FALLBACK).trim();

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
          <span className="env-flap" aria-hidden="true" />
          <span className="env-pocket" aria-hidden="true" />
          <span className="env-seal" aria-hidden="true">
            <span>❄</span>
          </span>
          <span className="env-to">{to.trim() ? `致 ${to.trim()}` : '致 你'}</span>
          <span className="env-hint">打开</span>
        </div>

        <article className="letter" aria-hidden={!open} aria-live="polite">
          <div className="letter-paper">
            <p className="letter-to">{to.trim() ? `致 ${to.trim()}` : '致 你'}</p>
            <p className="letter-text">{body}</p>
            {from.trim() ? <p className="letter-from">—— {from.trim()}</p> : null}
            <span className="letter-stamp" aria-hidden="true">
              ❄
            </span>
          </div>
        </article>
      </div>

      {open ? (
        <button type="button" className="accept" onClick={accept}>
          收下这份心意 ~
        </button>
      ) : null}
    </section>
  );
}
