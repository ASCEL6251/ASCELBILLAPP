/** Colour rules shared by bills, visiting cards and the logo palette. */

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (s: string) => HEX.test(s);

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function mix(a: string, b: string, t: number) {
  const x = channels(a);
  const y = channels(b);
  return toHex(x.map((n, i) => n + (y[i] - n) * t));
}

export function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((n) => {
    const s = n / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Darkens a colour only as far as needed for white text on it (and it on white paper) to stay readable. */
export function deepen(hex: string, min = 3.4) {
  let c = hex;
  for (let i = 0; i < 24 && contrast(c, '#FFFFFF') < min; i++) c = mix(c, '#000000', 0.08);
  return c;
}

/** Black or white, whichever reads better on the colour. */
export const inkOn = (hex: string) => (contrast(hex, '#FFFFFF') >= 3 ? '#FFFFFF' : '#15171C');

/** A second colour that sits well beside the first, for one-colour logos. */
export function partner(hex: string) {
  return luminance(hex) < 0.2 ? mix(hex, '#FFFFFF', 0.55) : mix(hex, '#000000', 0.5);
}

/** Colours found in the logo, strongest first. */
export const logoColors = (raw: string | undefined) => (raw ?? '').split(',').filter(isHex);

/**
 * Puts the best main colour first. A pale yellow or orange would have to be darkened to carry white text
 * and stop looking like the logo, so a deeper logo colour leads and the pale one becomes the accent.
 */
export function orderForPrint(found: string[]) {
  const lead = found.find((c) => contrast(c, '#FFFFFF') >= 3);
  return lead ? [lead, ...found.filter((c) => c !== lead)] : found;
}

/** Ready-made picks offered next to the logo colours. */
export const SWATCHES = [
  '#1D2D3D', '#2B2B2E', '#4A7099', '#1F5FBF', '#0B7A75', '#2F6F5E', '#3E7C2F', '#6B7A1E',
  '#A8823A', '#C4661F', '#B5543B', '#B3262E', '#A32A5B', '#6B3F69', '#5B3FA8', '#3B3F8F',
];
