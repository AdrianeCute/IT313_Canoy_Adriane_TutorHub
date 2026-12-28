
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type FilterState = {
  search: string;
  category: string;
  setSearch: (value: string) => void;
  setCategory: (value: string) => void;
  clearFilters: () => void;
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      search: '',
      category: '',

      setSearch: (value) => set({ search: value }),

      setCategory: (value) => set({ category: value }),

      clearFilters: () =>
        set({
          search: '',
          category: '',
        }),
    }),
    {
      name: 'tutorhub-filters',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
