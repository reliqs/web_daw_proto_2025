import { create } from 'zustand';

type ColorScheme = 'dark' | 'nord' | 'synthwave' | 'light' | 'monochrome' | 'minimal';
type CableStyle = 'smooth' | 'angular' | 'straight';

interface SettingsStore {
  colorScheme: ColorScheme;
  cableStyle: CableStyle;
  wallpaper?: string;
  setColorScheme: (scheme: ColorScheme) => void;
  setCableStyle: (style: CableStyle) => void;
  setWallpaper: (wallpaper?: string) => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  colorScheme: 'dark',
  cableStyle: 'smooth',
  wallpaper: undefined,
  setColorScheme: (scheme) => set({ colorScheme: scheme }),
  setCableStyle: (style) => set({ cableStyle: style }),
  setWallpaper: (wallpaper) => set({ wallpaper }),
}));
