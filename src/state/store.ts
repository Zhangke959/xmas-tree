import { create } from 'zustand';
import type { CardState } from './schema';
import { defaultCard, normalizeCard } from './defaults';

const STORAGE_KEY = 'xmas:card:v3';

function readDraft(): CardState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultCard();
    return normalizeCard(JSON.parse(raw) as Partial<CardState>);
  } catch {
    return defaultCard();
  }
}

type CardStore = {
  card: CardState;
  patch: (next: Partial<CardState>) => void;
  reset: () => void;
};

let pending: number | null = null;

function persist(card: CardState) {
  if (pending !== null) window.clearTimeout(pending);
  pending = window.setTimeout(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(card));
    } catch {
      /* private mode / quota: the draft simply does not survive a reload */
    }
  }, 220);
}

export const useCard = create<CardStore>((set) => {
  const card = typeof window === 'undefined' ? defaultCard() : readDraft();
  return {
    card,
    patch: (next) =>
      set((state) => {
        const merged = normalizeCard({ ...state.card, ...next });
        persist(merged);
        return { card: merged };
      }),
    reset: () => {
      const fresh = defaultCard();
      persist(fresh);
      set({ card: fresh });
    },
  };
});
