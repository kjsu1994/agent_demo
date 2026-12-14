import { create } from 'zustand';
import { api } from '../api/client';
import type { Category, Submission, User } from '../types';

interface AppState {
  user: User | null;
  authChecked: boolean;
  categories: Category[];
  compareList: Submission[];
  fetchSession: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  toggleCompare: (sub: Submission) => void;
  removeCompare: (id: number) => void;
  clearCompare: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  authChecked: false,
  categories: [],
  compareList: [],

  fetchSession: async () => {
    try {
      const user = await api.me();
      set({ user, authChecked: true });
      await get().fetchCategories();
    } catch {
      set({ user: null, authChecked: true, categories: [] });
    }
  },

  fetchCategories: async () => {
    try {
      const categories = await api.getCategories(false);
      set({ categories });
    } catch {
      set({ categories: [] });
    }
  },

  setUser: (user) => set({ user, authChecked: true }),

  logout: async () => {
    try {
      await api.logout();
    } finally {
      set({ user: null, categories: [], compareList: [] });
    }
  },

  toggleCompare: (sub) => {
    const current = get().compareList;
    const exists = current.some((item) => item.id === sub.id);
    if (exists) {
      set({ compareList: current.filter((item) => item.id !== sub.id) });
    } else if (current.length < 2) {
      set({ compareList: [...current, sub] });
    } else {
      // 2개가 이미 차 있으면 가장 오래된 것을 교체
      set({ compareList: [current[1], sub] });
    }
  },

  removeCompare: (id) =>
    set({ compareList: get().compareList.filter((item) => item.id !== id) }),

  clearCompare: () => set({ compareList: [] }),
}));