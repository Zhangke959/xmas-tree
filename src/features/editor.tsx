import { useEffect, useState } from 'react';
import { AURORA_TONES, TREE_TONES } from '../scene/palettes';
import { MUSIC_META, TEXT_LIMIT } from '../state/schema';
import { useCard } from '../state/store';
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

  return (
    <div className="app editor" data-panel={open ? 'open' : 'closed'}>
      <div className="stage-area">
        <Viewer state={card} compact={open && narrow} />
      </div>

      <aside className="panel" data-open={open ? 'true' : 'false'}>
        <div className="panel-bar">
          <div className="panel-dots">
            {TREE_TONES.map((tone) => (
              <button
                key={tone.id}
                type="button"
                className={tone.id === card.tree ? 'dot is-active' : 'dot'}
                style={{ background: tone.swatch }}
                aria-label={tone.label}
                onClick={() => patch({ tree: tone.id })}
              />
            ))}
          </div>
          <button type="button" className="panel-toggle" onClick={() => setOpen((value) => !value)}>
            {open ? '收起面板' : '定制这份祝福'}
          </button>
        </div>

        <div className="panel-body">
          <header className="panel-head">
            <h1>Only for you</h1>
            <p>树和天空各挑一种颜色，写下想说的话，链接发到微信就能收到。</p>
          </header>

          <section className="field">
            <h2>
              树的颜色
              <em>粒子、灯带、挂饰</em>
            </h2>
            <div className="palette-grid">
              {TREE_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  className={tone.id === card.tree ? 'palette is-active' : 'palette'}
                  onClick={() => patch({ tree: tone.id })}
                >
                  <i style={{ background: tone.swatch }} />
                  <b>{tone.label}</b>
                  <small>{tone.note}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="field">
            <h2>
              极光
              <em>天空、冰面、题字</em>
            </h2>
            <div className="palette-grid">
              {AURORA_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  className={tone.id === card.aurora ? 'palette is-active' : 'palette'}
                  onClick={() => patch({ aurora: tone.id })}
                >
                  <i style={{ background: tone.swatch }} />
                  <b>{tone.label}</b>
                  <small>{tone.note}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="field">
            <h2>祝福</h2>
            <label className="switch">
              <input
                type="checkbox"
                checked={card.letter}
                onChange={(event) => patch({ letter: event.target.checked })}
              />
              <i aria-hidden="true" />
              <b>附一封信</b>
              <small>
                {card.letter
                  ? '对方先看到信封，拆开后才是树和文字'
                  : '关掉后直接发圣诞树动画，没有信封和文字'}
              </small>
            </label>
            {card.letter ? (
              <>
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
              </>
            ) : (
              <p className="field-note">
                分享页会直接播放圣诞树动画，Merry Christmas 出现在最后。
              </p>
            )}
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

      {sharing ? <ShareSheet card={card} onClose={() => setSharing(false)} /> : null}
    </div>
  );
}
