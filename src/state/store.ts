import { create } from 'zustand';
import type { CardState } from './schema';
import { defaultCard, normalizeCard } from './defaults';

/**
 * The editor always boots from the same defaults, for everyone: no draft is
 * restored, so a visitor sees exactly the curated page. A share link still
 * overrides this by patching the store from its payload once the hash is read.
 */
type CardStore = {
  card: CardState;
  patch: (next: Partial<CardState>) => void;
  reset: () => void;
};

// Older builds kept a draft here; drop it so a stale card can never come back.
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('xmas:card:v3');
  } catch {
    /* private mode */
  }
}

export const useCard = create<CardStore>((set) => ({
  card: defaultCard(),
  patch: (next) => set((state) => ({ card: normalizeCard({ ...state.card, ...next }) })),
  reset: () => set({ card: defaultCard() }),
}));
