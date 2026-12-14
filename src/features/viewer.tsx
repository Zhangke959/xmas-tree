import { useCallback, useEffect, useRef, useState } from 'react';
import { music } from '../lib/music';
import { findLook } from '../scene/palettes';
import type { CardState } from '../state/schema';
import { Reveal } from './reveal';
import { SceneHost, type StageApi } from './scene-host';

type Props = {
  state: CardState;
  preview?: boolean;
  onClose?: () => void;
  onReady?: (api: StageApi) => void;
  /** Editing on a phone: hide the baked greeting so the wish text has room. */
  compact?: boolean;
  /** The receiver's route: start on the sealed envelope instead of the tree. */
  reveal?: boolean;
};

/**
 * The card as the receiver sees it: a full-bleed aurora tree with the wish laid
 * over the lower third, sized by the same aspect buckets the renderer uses.
 */
export function Viewer({ state, preview = false, onClose, onReady, compact, reveal = false }: Props) {
  const look = findLook(state.tree, state.aurora);
  const [sound, setSound] = useState(state.music !== 'none');
  // The receiver opens the link onto a sealed envelope; the tree only plays once
  // they accept the letter. Author previews skip straight to the tree.
  const [revealed, setRevealed] = useState(!reveal);
  const startedRef = useRef(false);

  useEffect(() => {
    if (state.music === 'none' && sound) setSound(false);
  }, [state.music, sound]);

  useEffect(() => {
    if (!preview && revealed && sound && !startedRef.current) {
      startedRef.current = true;
      music.play(state.music);
    }
    return () => {
      if (!preview) music.stop();
    };
  }, [preview, revealed, sound, state.music]);

  const accept = useCallback(() => {
    setRevealed(true);
    if (sound && !startedRef.current) {
      startedRef.current = true;
      music.play(state.music);
    }
  }, [sound, state.music]);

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
      <SceneHost
        look={look}
        compact={compact}
        veiled={!revealed}
        time={revealed ? undefined : 0}
        onReady={onReady}
      >
        {revealed && !reveal ? (
          <div className="wish" aria-live="polite">
            {state.to.trim() ? <p className="wish-to">致 {state.to.trim()}</p> : null}
            {state.text.trim() ? <p className="wish-text">{state.text.trim()}</p> : null}
            {state.from.trim() ? <p className="wish-from">—— {state.from.trim()}</p> : null}
          </div>
        ) : null}
      </SceneHost>
      {!revealed ? (
        <Reveal
          to={state.to}
          from={state.from}
          text={state.text}
          onAccept={accept}
        />
      ) : null}
      {revealed && state.music !== 'none' ? (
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
