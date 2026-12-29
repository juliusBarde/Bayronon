import { create } from 'zustand';
import type { NewObligation, Obligation } from '../models';
import { createObligation, listObligations } from '../storage/obligationsRepository';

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
  return [...obligations].sort((left, right) => {
    if (left.dueDate && right.dueDate) {
      return left.dueDate.localeCompare(right.dueDate) || right.id - left.id;
    }
    if (left.dueDate) {
      return -1;
    }
    if (right.dueDate) {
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
      const obligations = await listObligations();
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
