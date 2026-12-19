import type { CardState } from './schema';
import { TEXT_LIMIT } from './schema';
import { looksFromLegacyPalette } from '../scene/palettes';

export const DEFAULT_MESSAGE = '愿这棵树替我把一整年的好运，都挂在你身上。';

export const DEFAULT_FROM = '';

export function defaultCard(): CardState {
  return {
    tree: 'silver',
    aurora: 'aurora',
    to: '',
    from: DEFAULT_FROM,
    text: DEFAULT_MESSAGE,
    // The editor opens as the tree only; a letter is an opt-in that travels
    // with the link (see the `letter` bit in codec.ts).
    letter: false,
    music: 'jingle',
    ts: Date.now(),
  };
}

const clip = (value: unknown, limit: number, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  return value.replace(/\r\n?/g, '\n').slice(0, limit);
};

/** Never trust the hash or localStorage: everything that reaches React is normalised. */
export function normalizeCard(raw: Partial<CardState> | null | undefined): CardState {
  const base = defaultCard();
  if (!raw || typeof raw !== 'object') return base;
  const music = raw.music;
  // Drafts written before the two-knob split carry a single `palette` id.
  const legacy = typeof (raw as { palette?: unknown }).palette === 'string'
    ? looksFromLegacyPalette((raw as { palette: string }).palette)
    : null;
  return {
    tree: typeof raw.tree === 'string' && raw.tree ? raw.tree : legacy?.tree ?? base.tree,
    aurora: typeof raw.aurora === 'string' && raw.aurora ? raw.aurora : legacy?.aurora ?? base.aurora,
    to: clip(raw.to, TEXT_LIMIT.name, base.to),
    from: clip(raw.from, TEXT_LIMIT.name, base.from),
    text: clip(raw.text, TEXT_LIMIT.message, base.text),
    letter: typeof raw.letter === 'boolean' ? raw.letter : base.letter,
    music:
      music === 'jingle' || music === 'waltz' || music === 'silent' || music === 'none'
        ? music
        : base.music,
    ts: typeof raw.ts === 'number' && Number.isFinite(raw.ts) ? raw.ts : Date.now(),
  };
}
