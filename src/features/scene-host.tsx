import { useEffect, useRef, type ReactNode } from 'react';
import { createAuroraStage } from '../scene/aurora';
import type { Look } from '../scene/palettes';

export type StageApi = ReturnType<typeof createAuroraStage>;

type Props = {
  look: Look;
  /** Freeze on a single frame (used by posters and previews). */
  time?: number;
  renderer?: 'webgl2' | 'canvas2d';
  /** Hide the baked greeting so live text gets a clean band. */
  compact?: boolean;
  /** Hide the falling star (the receive page holds it behind the envelope). */
  veiled?: boolean;
  className?: string;
  onReady?: (api: StageApi) => void;
  children?: ReactNode;
};

/**
 * Hosts the aurora scene. The renderer is plain JS and owns its canvases, so
 * React only mounts the host element and forwards colour changes.
 */
export function SceneHost({ look, time, renderer, compact, veiled, className, onReady, children }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<StageApi | null>(null);
  const lookRef = useRef(look);
  const readyRef = useRef(onReady);
  lookRef.current = look;
  readyRef.current = onReady;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const flagged = new URLSearchParams(window.location.search).get('renderer');
    const api = createAuroraStage(host, {
      look: lookRef.current,
      time,
      compact,
      veiled,
      renderer: renderer ?? (flagged === 'canvas2d' ? 'canvas2d' : undefined),
      qa: new URLSearchParams(window.location.search).has('qa'),
    });
    apiRef.current = api;
    readyRef.current?.(api);
    return () => {
      api.dispose();
      apiRef.current = null;
    };
    // The scene is created once; the look and time are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.setLook(look);
  }, [look]);

  useEffect(() => {
    if (time != null) apiRef.current?.freeze(time);
    else apiRef.current?.resume();
  }, [time]);

  useEffect(() => {
    apiRef.current?.setCompact(compact ?? false);
  }, [compact]);

  useEffect(() => {
    apiRef.current?.setVeiled(veiled ?? false);
  }, [veiled]);

  return (
    <div ref={hostRef} className={className ? `aurora-host ${className}` : 'aurora-host'}>
      {children}
    </div>
  );
}
