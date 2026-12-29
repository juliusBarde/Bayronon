import { create } from 'zustand';
import type { Bill, ResolvedStatus, SavedOccurrence } from '../models';
import { listOccurrences, saveOccurrence } from '../storage/obligationsRepository';

interface OccurrencesState {
  /** Null until loaded, so unknown statuses are never shown as pending. */
  occurrences: SavedOccurrence[] | null;
  error: string | null;
  revision: number;
  load: () => Promise<void>;
  resolve: (bill: Bill, status: ResolvedStatus) => Promise<void>;
}

export const useOccurrencesStore = create<OccurrencesState>((set, get) => ({
  occurrences: null,
  error: null,
  revision: 0,
  load: async () => {
    const revision = get().revision;
    set({ error: null });
    try {
      const occurrences = await listOccurrences();
      // A save that finished during this load is newer than what was read.
      set((state) => (state.revision === revision ? { occurrences } : {}));
    } catch (error) {
      const detail = error instanceof Error ? `: ${error.message}` : '';
      set({ error: `Unable to load bill statuses${detail}` });
    }
  },
  resolve: async (bill, status) => {
    const saved = await saveOccurrence(bill, status);
    set((state) => ({
      occurrences: [...(state.occurrences ?? []).filter((item) => item.id !== saved.id), saved],
      revision: state.revision + 1,
    }));
  },
}));
