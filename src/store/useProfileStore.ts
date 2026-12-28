import { create } from 'zustand';

type ProfileState = {
  photoUri: string | null;
  setPhotoUri: (uri: string | null) => void;
  clearPhoto: () => void;
};

export const useProfileStore = create<ProfileState>((set) => ({
  photoUri: null,

  setPhotoUri: (uri) => set({ photoUri: uri }),

  clearPhoto: () => set({ photoUri: null }),
}));