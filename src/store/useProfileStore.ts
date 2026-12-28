import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ProfileState = {
  photoUri: string | null;
  setPhotoUri: (uri: string | null) => void;
  clearPhoto: () => void;
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      photoUri: null,

      setPhotoUri: (uri) => set({ photoUri: uri }),

      clearPhoto: () => set({ photoUri: null }),
    }),
    {
      name: 'tutorhub-profile',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);