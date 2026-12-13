import { useEffect, useRef, type ReactNode } from 'react';
import { createAuroraStage } from '../scene/aurora';
import type { Palette } from '../scene/palettes';

export type StageApi = ReturnType<typeof createAuroraStage>;

type Props = {
  palette: Palette;
  /** Freeze on a single frame (used by posters and previews). */
  time?: number;
  renderer?: 'webgl2' | 'canvas2d';
  /** Hide the baked greeting so live text gets a clean band. */
  compact?: boolean;
  className?: string;
  onReady?: (api: StageApi) => void;
  children?: ReactNode;
};

/**
 * Hosts the aurora scene. The renderer is plain JS and owns its canvases, so
 * React only mounts the host element and forwards palette changes.
 */
export function SceneHost({ palette, time, renderer, compact, className, onReady, children }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<StageApi | null>(null);
  const paletteRef = useRef(palette);
  const readyRef = useRef(onReady);
  paletteRef.current = palette;
  readyRef.current = onReady;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const flagged = new URLSearchParams(window.location.search).get('renderer');
    const api = createAuroraStage(host, {
      palette: paletteRef.current,
      time,
      compact,
      renderer: renderer ?? (flagged === 'canvas2d' ? 'canvas2d' : undefined),
      qa: new URLSearchParams(window.location.search).has('qa'),
    });
    apiRef.current = api;
    readyRef.current?.(api);
    return () => {
      api.dispose();
      apiRef.current = null;
    };
    // The scene is created once; palette and time are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.setPalette(palette);
  }, [palette]);

  useEffect(() => {
    if (time != null) apiRef.current?.freeze(time);
  }, [time]);

  useEffect(() => {
    apiRef.current?.setCompact(compact ?? false);
  }, [compact]);

  return (
    <div ref={hostRef} className={className ? `aurora-host ${className}` : 'aurora-host'}>
      {children}
    </div>
  );
}
