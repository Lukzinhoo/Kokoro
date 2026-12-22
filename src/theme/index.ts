import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { create } from 'zustand';

const dark = {
  background: '#121017',
  surface: '#1D1A25',
  surfaceHigh: '#2A2634',
  border: '#332E3F',
  text: '#FFFFFF',
  textSoft: '#D6D1DE',
  muted: '#A29BB0',
  accent: '#FF6FA3',
  /** Fundo de botões: sempre com texto branco. */
  accentStrong: '#D6245F',
  gold: '#E8C25A',
  danger: '#FF7A7A',
  super: '#8FB8FF',
  success: '#5CE0A5',
};

export type Colors = typeof dark;

const light: Colors = {
  background: '#FFFFFF',
  surface: '#F6F3F8',
  surfaceHigh: '#EAE5EF',
  border: '#DDD6E4',
  text: '#1B1722',
  textSoft: '#453E50',
  muted: '#6A6276',
  accent: '#C41E57',
  accentStrong: '#D6245F',
  gold: '#8A6500',
  danger: '#C4262E',
  super: '#1F5FC4',
  success: '#137A4B',
};

/** Sobre fotos o texto é sempre claro, nos dois temas. */
export const ON_PHOTO = {
  text: '#FFFFFF',
  soft: '#E4E0EA',
  scrim: ['rgba(18,16,23,0)', 'rgba(18,16,23,0.78)', '#121017'] as const,
  glass: 'rgba(18,16,23,0.6)',
};

export const BRAND_GRADIENT = ['#E0336F', '#A033C4'] as const;

export type ThemePreference = 'system' | 'light' | 'dark';

/** Também lida por public/theme.js antes de o app carregar. */
const STORAGE_KEY = 'kokoro-theme';

export const useThemePreference = create<{
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}>((set) => ({
  preference: 'system',
  setPreference: (preference) => {
    set({ preference });
    AsyncStorage.setItem(STORAGE_KEY, preference).catch(() => {});
  },
}));

AsyncStorage.getItem(STORAGE_KEY)
  .then((saved) => {
    if (saved === 'light' || saved === 'dark') {
      useThemePreference.setState({ preference: saved });
    }
  })
  .catch(() => {});

export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const preference = useThemePreference((state) => state.preference);
  if (preference !== 'system') {
    return preference;
  }
  return system === 'light' ? 'light' : 'dark';
}

export function useColors(): Colors {
  return useScheme() === 'light' ? light : dark;
}

/** Estilos que dependem do tema, criados uma vez para cada um. */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(
  factory: (colors: Colors) => T & StyleSheet.NamedStyles<T>,
): () => T {
  return function useStyles() {
    const colors = useColors();
    return useMemo(() => cached(factory, colors), [colors]);
  };
}

const cache = new WeakMap<object, Map<Colors, unknown>>();

function cached<T extends StyleSheet.NamedStyles<T>>(
  factory: (colors: Colors) => T & StyleSheet.NamedStyles<T>,
  colors: Colors,
): T {
  const byTheme = cache.get(factory) ?? new Map<Colors, unknown>();
  cache.set(factory, byTheme);
  if (!byTheme.has(colors)) {
    byTheme.set(colors, StyleSheet.create(factory(colors)));
  }
  return byTheme.get(colors) as T;
}
