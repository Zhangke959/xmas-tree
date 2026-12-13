import { useCallback, useEffect, useRef, useState } from 'react';
import { music } from '../lib/music';
import { findPalette } from '../scene/palettes';
import type { CardState } from '../state/schema';
import { SceneHost, type StageApi } from './scene-host';

type Props = {
  state: CardState;
  preview?: boolean;
  onClose?: () => void;
  onReady?: (api: StageApi) => void;
  /** Editing on a phone: hide the baked greeting so the wish text has room. */
  compact?: boolean;
};

/**
 * The card as the receiver sees it: a full-bleed aurora tree with the wish laid
 * over the lower third, sized by the same aspect buckets the renderer uses.
 */
export function Viewer({ state, preview = false, onClose, onReady, compact }: Props) {
  const palette = findPalette(state.palette);
  const [sound, setSound] = useState(state.music !== 'none');
  const startedRef = useRef(false);

  useEffect(() => {
    if (state.music === 'none' && sound) setSound(false);
  }, [state.music, sound]);

  useEffect(() => {
    if (!preview && sound && !startedRef.current) {
      startedRef.current = true;
      music.play(state.music);
    }
    return () => {
      if (!preview) music.stop();
    };
  }, [preview, sound, state.music]);

  const toggleSound = useCallback(() => {
    setSound((current) => {
      const next = !current;
      if (next) music.play(state.music);
      else music.stop();
      return next;
    });
  }, [state.music]);

  return (
    <div className={preview ? 'viewer is-preview' : 'viewer'}>
      <SceneHost palette={palette} compact={compact} onReady={onReady}>
        <div className="wish" aria-live="polite">
          {state.to.trim() ? <p className="wish-to">致 {state.to.trim()}</p> : null}
          {state.text.trim() ? <p className="wish-text">{state.text.trim()}</p> : null}
          {state.from.trim() ? <p className="wish-from">—— {state.from.trim()}</p> : null}
        </div>
      </SceneHost>
      {state.music !== 'none' ? (
        <button
          type="button"
          className={sound ? 'sound-toggle is-on' : 'sound-toggle'}
          onClick={toggleSound}
          aria-label={sound ? '关闭音乐' : '播放音乐'}
        >
          <span aria-hidden="true">{sound ? '♪' : '♪̸'}</span>
        </button>
      ) : null}
      {preview && onClose ? (
        <button type="button" className="preview-close" onClick={onClose} aria-label="关闭预览">
          ×
        </button>
      ) : null}
    </div>
  );
}
