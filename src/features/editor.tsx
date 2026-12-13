import { useCallback, useEffect, useRef, useState } from 'react';
import { PALETTES } from '../scene/palettes';
import { MUSIC_META, TEXT_LIMIT } from '../state/schema';
import { useCard } from '../state/store';
import type { StageApi } from './scene-host';
import { ShareSheet } from './share-sheet';
import { Viewer } from './viewer';

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 899px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 899px)');
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}

export function Editor() {
  const card = useCard((state) => state.card);
  const patch = useCard((state) => state.patch);
  const reset = useCard((state) => state.reset);
  // Wide screens keep the sidebar permanently docked; phones start folded away.
  const [open, setOpen] = useState(() => !window.matchMedia('(max-width: 899px)').matches);
  const [sharing, setSharing] = useState(false);
  const narrow = useNarrow();
  const stage = useRef<StageApi | null>(null);

  const snapshot = useCallback(() => {
    try {
      return stage.current?.snapshot() ?? '';
    } catch {
      return '';
    }
  }, []);

  return (
    <div className="app editor" data-panel={open ? 'open' : 'closed'}>
      <div className="stage-area">
        <Viewer
          state={card}
          compact={open && narrow}
          onReady={(api) => {
            stage.current = api;
          }}
        />
      </div>

      <aside className="panel" data-open={open ? 'true' : 'false'}>
        <div className="panel-bar">
          <div className="panel-dots">
            {PALETTES.map((palette) => (
              <button
                key={palette.id}
                type="button"
                className={palette.id === card.palette ? 'dot is-active' : 'dot'}
                style={{ background: palette.swatch }}
                aria-label={palette.label}
                onClick={() => patch({ palette: palette.id })}
              />
            ))}
          </div>
          <button type="button" className="panel-toggle" onClick={() => setOpen((value) => !value)}>
            {open ? '收起面板' : '定制这份祝福'}
          </button>
        </div>

        <div className="panel-body">
          <header className="panel-head">
            <h1>种一棵圣诞树</h1>
            <p>调一套配色，写下想说的话，链接发到微信就能收到。</p>
          </header>

          <section className="field">
            <h2>配色</h2>
            <div className="palette-grid">
              {PALETTES.map((palette) => (
                <button
                  key={palette.id}
                  type="button"
                  className={palette.id === card.palette ? 'palette is-active' : 'palette'}
                  onClick={() => patch({ palette: palette.id })}
                >
                  <i style={{ background: palette.swatch }} />
                  <b>{palette.label}</b>
                  <small>{palette.note}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="field">
            <h2>祝福</h2>
            <label className="input">
              <span>给谁</span>
              <input
                value={card.to}
                maxLength={TEXT_LIMIT.name}
                placeholder="TA 的名字"
                onChange={(event) => patch({ to: event.target.value })}
              />
            </label>
            <label className="input">
              <span>署名</span>
              <input
                value={card.from}
                maxLength={TEXT_LIMIT.name}
                placeholder="你的名字"
                onChange={(event) => patch({ from: event.target.value })}
              />
            </label>
            <label className="input input-area">
              <span>
                想说的话
                <em>
                  {card.text.length}/{TEXT_LIMIT.message}
                </em>
              </span>
              <textarea
                value={card.text}
                maxLength={TEXT_LIMIT.message}
                rows={3}
                placeholder="写一句只有你们懂的话"
                onChange={(event) => patch({ text: event.target.value })}
              />
            </label>
          </section>

          <section className="field">
            <h2>音乐</h2>
            <div className="chips">
              {MUSIC_META.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={entry.id === card.music ? 'chip is-active' : 'chip'}
                  onClick={() => patch({ music: entry.id })}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </section>

          <div className="panel-actions">
            <button type="button" className="btn btn-primary" onClick={() => setSharing(true)}>
              分享这棵树
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                reset();
                setOpen(false);
              }}
            >
              重置
            </button>
          </div>
        </div>
      </aside>

      {sharing ? (
        <ShareSheet card={card} snapshot={snapshot} onClose={() => setSharing(false)} />
      ) : null}
    </div>
  );
}
