// Design tokens shared with the AscelStack One desktop app (ascelstack-desktop app.css, light theme):
// white flat boxes, 1px grey borders, small corners, Inter, and one steel accent. No decorative shadows.
export const colors = {
  // Brand
  ink: '#1D2D3D',
  inkDeep: '#142130',
  inkRaised: '#23374B',
  icon: '#1D2D3D',
  tint: '#94BCE3',
  onInk: '#F2F2F3',
  onInkMuted: '#9FB0C1',
  lineOnInk: 'rgba(242,242,243,0.12)',
  // Accent
  accent: '#4A7099',
  accentText: '#3B5F86',
  tintSoft: '#EAF1F8',
  // Surfaces
  canvas: '#F7F7F8',
  card: '#FFFFFF',
  white: '#FFFFFF',
  paper: '#F7F7F8',
  paperRaised: '#FFFFFF',
  paperSunk: '#F0F1F3',
  sunken: '#F0F1F3',
  active: '#E9EAED',
  // Text (faint is a step darker than desktop so small labels stay readable on a phone)
  text: '#15171C',
  textMuted: '#5B616D',
  textFaint: '#767D89',
  // Borders
  line: '#E4E5E8',
  lineSubtle: '#EEEEF1',
  lineStrong: '#D3D5DA',
  // Status
  success: '#1F7A4A',
  successSoft: '#E8F5EE',
  danger: '#B4322F',
  dangerSoft: '#FCECEC',
  warn: '#9A5B06',
  warnSoft: '#FDF3E3',
  gold: '#C9A14A',
  goldSoft: '#FDF3E3',
  violet: '#6246C9',
};

export const fonts = {
  display: 'Inter_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  // Desktop headings sit at 620-650, so the heaviest weight here is semibold.
  bold: 'Inter_600SemiBold',
  // One family across the app. Kept as aliases so numbers line up without a second font.
  mono: 'Inter_500Medium',
  monoMedium: 'Inter_600SemiBold',
};

export const radius = { s: 6, m: 8, l: 10, xl: 14, pill: 999 };
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 28 };

export const shadow = {
  card: { shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 1, shadowOffset: { width: 0, height: 1 }, elevation: 0 },
  lift: { shadowColor: '#0F141E', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
};
