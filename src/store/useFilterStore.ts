import { create } from 'zustand';

type FilterState = {
  search: string;
  category: string;
  setSearch: (value: string) => void;
  setCategory: (value: string) => void;
  clearFilters: () => void;
};

export const useFilterStore = create<FilterState>((set) => ({
  search: '',
  category: '',

  setSearch: (value) => set({ search: value }),

  setCategory: (value) => set({ category: value }),

  clearFilters: () => set({
    search: '',
    category: '',
  }),
}));