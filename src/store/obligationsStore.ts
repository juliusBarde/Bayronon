import { create } from 'zustand';
import type { NewObligation, Obligation } from '../models';
import { createObligation, listObligations } from '../storage/obligationsRepository';
import { getEffectiveDueDate } from '../utils/recurrence';

interface ObligationsState {
  obligations: Obligation[];
  isLoading: boolean;
  error: string | null;
  revision: number;
  load: () => Promise<void>;
  add: (input: NewObligation) => Promise<Obligation>;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? `${fallback}: ${error.message}` : fallback;
}

function sortObligations(obligations: Obligation[]): Obligation[] {
  const now = new Date();
  return [...obligations].sort((left, right) => {
    const leftDate = getEffectiveDueDate(left, now);
    const rightDate = getEffectiveDueDate(right, now);
    if (leftDate && rightDate) {
      return leftDate.localeCompare(rightDate) || right.id - left.id;
    }
    if (leftDate) {
      return -1;
    }
    if (rightDate) {
      return 1;
    }
    return right.id - left.id;
  });
}

export const useObligationsStore = create<ObligationsState>((set, get) => ({
  obligations: [],
  isLoading: false,
  error: null,
  revision: 0,
  load: async () => {
    const revision = get().revision;
    set({ isLoading: true, error: null });
    try {
      const obligations = sortObligations(await listObligations());
      set((state) => state.revision === revision
        ? { obligations, isLoading: false, error: null }
        : { isLoading: false });
    } catch (error) {
      set((state) => state.revision === revision
        ? { isLoading: false, error: errorMessage(error, 'Unable to load obligations') }
        : { isLoading: false });
    }
  },
  add: async (input) => {
    set({ error: null });
    try {
      const obligation = await createObligation(input);
      set((state) => ({
        obligations: sortObligations([
          ...state.obligations.filter((item) => item.id !== obligation.id),
          obligation,
        ]),
        error: null,
        revision: state.revision + 1,
      }));
      return obligation;
    } catch (error) {
      set({ error: errorMessage(error, 'Unable to save obligation') });
      throw error;
    }
  },
}));
