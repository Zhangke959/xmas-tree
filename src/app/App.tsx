import { useEffect, useState } from 'react';
import { Editor } from '../features/editor';
import { Viewer } from '../features/viewer';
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

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return (
    <>
      {route.mode === 'view' && route.card ? (
        // The shared card stays read-only: no way into the editor from a gift link.
        <Viewer state={route.card} reveal />
      ) : (
        <Editor />
      )}
      {/* ICP filing mark: required on the site's front page, kept on every route. */}
      <footer className="site-footer">
        <a href="https://beian.miit.gov.cn" target="_blank" rel="noreferrer noopener">
          ��ICP��2026104919��-1
        </a>
      </footer>
    </>
  );
}
