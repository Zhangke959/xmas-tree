import { useEffect, useState } from 'react';
import { Editor } from '../features/editor';
import { Gate } from '../features/gate';
import { Viewer } from '../features/viewer';
import { isStudioUnlocked } from '../lib/gate';
import { decodeCard, parsePayloadFromHash } from '../state/codec';
import type { CardState } from '../state/schema';

function readRoute(): { mode: 'view' | 'edit'; card: CardState | null } {
  const payload = parsePayloadFromHash(window.location.hash);
  if (!payload) return { mode: 'edit', card: null };
  const card = decodeCard(payload);
  return card ? { mode: 'view', card } : { mode: 'edit', card: null };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [unlocked, setUnlocked] = useState(isStudioUnlocked);

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  if (route.mode === 'view' && route.card) {
    // The shared card stays read-only: no way into the editor from a gift link.
    return <Viewer state={route.card} reveal />;
  }

  if (!unlocked) {
    return <Gate onUnlock={() => setUnlocked(true)} />;
  }

  return <Editor />;
}
