// App colour chosen by the user. Only brand colours move: buttons, icons, selected tabs and charts.
// White surfaces, text and status colours (money in, money out, low stock) stay the same in every theme.
// THEMES is kept identical to src/theme.ts in the Ascel Bill desktop app.
import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import { contrast, deepen, isHex, mix } from '@/templates/color';
import { colors } from './theme';

export const THEMES = [
  { id: 'blue', label: 'Steel Blue', color: '#4A7099' },
  { id: 'green', label: 'Forest Green', color: '#165535' },
  { id: 'olive', label: 'Olive', color: '#5F6B2A' },
  { id: 'teal', label: 'Teal', color: '#0F766E' },
  { id: 'royal', label: 'Royal Blue', color: '#1F5FBF' },
  { id: 'indigo', label: 'Indigo', color: '#4B45A6' },
  { id: 'plum', label: 'Plum', color: '#7A3B78' },
  { id: 'rose', label: 'Rose', color: '#A9325F' },
  { id: 'maroon', label: 'Maroon', color: '#7F1D2D' },
  { id: 'rust', label: 'Rust', color: '#A94A22' },
  { id: 'coffee', label: 'Coffee', color: '#6B4A36' },
  { id: 'graphite', label: 'Graphite', color: '#3A3D44' },
] as const;

export const DEFAULT_THEME = 'blue';
/** Key in the prefs table. The value is a theme id, or a colour code for the user's own colour. */
export const THEME_PREF = 'app.theme';

const BRAND = ['icon', 'ink', 'inkDeep', 'inkRaised', 'tint', 'onInkMuted', 'accent', 'accentText', 'tintSoft'] as const;
type Brand = Record<(typeof BRAND)[number], string>;
const original = Object.fromEntries(BRAND.map((k) => [k, colors[k]])) as Brand;

/** White button text needs a contrast of 4.5, so a pale pick is darkened just enough. */
export const buttonColour = (hex: string) => deepen(hex, 4.5);

function brandFrom(hex: string): Brand {
  const accent = buttonColour(hex);
  const tint = mix(accent, '#FFFFFF', 0.5);
  let accentText = mix(accent, '#000000', 0.15);
  const tintSoft = mix(accent, '#FFFFFF', 0.9);
  while (contrast(accentText, tintSoft) < 4.5) accentText = mix(accentText, '#000000', 0.08);
  return {
    accent,
    accentText,
    tint,
    tintSoft,
    icon: accentText,
    ink: mix(accent, '#0E1218', 0.6),
    inkDeep: mix(accent, '#0E1218', 0.76),
    inkRaised: mix(accent, '#0E1218', 0.48),
    onInkMuted: mix(tint, '#C4C8CE', 0.5),
  };
}

/** The main colour of a saved value. Unknown values fall back to the default. */
export function themeColour(value: string) {
  return THEMES.find((t) => t.id === value)?.color ?? (isHex(value) ? value.toUpperCase() : THEMES[0].color);
}

let current: string = DEFAULT_THEME;
const listeners = new Set<() => void>();

export function applyTheme(value: string | undefined) {
  const next = THEMES.some((t) => t.id === value) || isHex(value ?? '') ? (value as string) : DEFAULT_THEME;
  if (next === current) return;
  current = next;
  Object.assign(colors, next === DEFAULT_THEME ? original : brandFrom(themeColour(next)));
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Redraws the component when the app colour changes. Every screen, and every memo() component using `colors`, calls this. */
export const useTheme = () => useSyncExternalStore(subscribe, () => current);

type Sheet = Parameters<typeof StyleSheet.create>[0];

/** Like StyleSheet.create, but rebuilt when the app colour changes. Use it wherever a style reads `colors`. */
export function themedStyles<T extends Sheet>(make: () => T & Sheet): T {
  let builtFor = '';
  let sheet = {} as T;
  return new Proxy({} as T, {
    get(_, key) {
      if (builtFor !== current) {
        sheet = StyleSheet.create(make());
        builtFor = current;
      }
      return sheet[key as keyof T];
    },
  });
}
