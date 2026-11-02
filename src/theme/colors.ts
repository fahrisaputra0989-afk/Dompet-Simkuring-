export const lightColors = {
  primary: '#16834A',
  primaryDeep: '#0E5C33',
  primarySoft: '#E3F2E8',
  text: '#14201A',
  muted: '#6B746E',
  background: '#F6F5F0',
  card: '#FFFFFF',
  border: '#E8E6DE',
  income: '#16834A',
  expense: '#D9483B',
  warn: '#D98A1F',
};

export const darkColors: typeof lightColors = {
  primary: '#2DBE6C',
  primaryDeep: '#0F6B3A',
  primarySoft: '#15291E',
  text: '#EEF3EF',
  muted: '#8A968F',
  background: '#0B0F0D',
  card: '#141B17',
  border: '#222C26',
  income: '#2DBE6C',
  expense: '#F0675A',
  warn: '#F0A93C',
};

export type AccentKey = string;
type AccentSet = { primary: string; primaryDeep: string; primarySoft: string };

export const ACCENTS: { key: AccentKey; label: string; light: AccentSet; dark: AccentSet }[] = [
  {
    key: 'hijau',
    label: 'Hijau',
    light: { primary: '#16834A', primaryDeep: '#0E5C33', primarySoft: '#E3F2E8' },
    dark: { primary: '#2DBE6C', primaryDeep: '#0F6B3A', primarySoft: '#15291E' },
  },
  {
    key: 'teal',
    label: 'Teal',
    light: { primary: '#0D9488', primaryDeep: '#0F766E', primarySoft: '#DDF3F0' },
    dark: { primary: '#2DD4BF', primaryDeep: '#0F6F66', primarySoft: '#12292A' },
  },
  {
    key: 'langit',
    label: 'Langit',
    light: { primary: '#0284C7', primaryDeep: '#075985', primarySoft: '#DDF0FA' },
    dark: { primary: '#38BDF8', primaryDeep: '#0B5C8A', primarySoft: '#10283A' },
  },
  {
    key: 'biru',
    label: 'Biru',
    light: { primary: '#2563EB', primaryDeep: '#1E40AF', primarySoft: '#E3ECFD' },
    dark: { primary: '#5B9BFF', primaryDeep: '#1B3F8F', primarySoft: '#14223D' },
  },
  {
    key: 'nila',
    label: 'Nila',
    light: { primary: '#4F46E5', primaryDeep: '#3730A3', primarySoft: '#E5E4FB' },
    dark: { primary: '#818CF8', primaryDeep: '#3D38A8', primarySoft: '#1C1B3A' },
  },
  {
    key: 'ungu',
    label: 'Ungu',
    light: { primary: '#7C3AED', primaryDeep: '#5B21B6', primarySoft: '#EDE5FB' },
    dark: { primary: '#A78BFA', primaryDeep: '#5B2FB3', primarySoft: '#221A3A' },
  },
  {
    key: 'magenta',
    label: 'Magenta',
    light: { primary: '#C026D3', primaryDeep: '#86198F', primarySoft: '#F7E1FA' },
    dark: { primary: '#E879F9', primaryDeep: '#8B1C99', primarySoft: '#321638' },
  },
  {
    key: 'pink',
    label: 'Pink',
    light: { primary: '#DB2777', primaryDeep: '#9D174D', primarySoft: '#FBE3EE' },
    dark: { primary: '#F472B6', primaryDeep: '#9D2463', primarySoft: '#331423' },
  },
  {
    key: 'mawar',
    label: 'Mawar',
    light: { primary: '#E11D48', primaryDeep: '#9F1239', primarySoft: '#FCE4EA' },
    dark: { primary: '#FB7185', primaryDeep: '#A3213F', primarySoft: '#341520' },
  },
  {
    key: 'oranye',
    label: 'Oranye',
    light: { primary: '#EA580C', primaryDeep: '#C2410C', primarySoft: '#FCEBDD' },
    dark: { primary: '#FB923C', primaryDeep: '#B8460F', primarySoft: '#33200F' },
  },
  {
    key: 'emas',
    label: 'Emas',
    light: { primary: '#B7791F', primaryDeep: '#8A5A12', primarySoft: '#F7EBD3' },
    dark: { primary: '#E0A83A', primaryDeep: '#8A5A12', primarySoft: '#302410' },
  },
  {
    key: 'cokelat',
    label: 'Cokelat',
    light: { primary: '#8B5E3C', primaryDeep: '#5E3B22', primarySoft: '#F1E7DE' },
    dark: { primary: '#C49A77', primaryDeep: '#6B4429', primarySoft: '#2B1F17' },
  },
  {
    key: 'abu',
    label: 'Abu',
    light: { primary: '#475569', primaryDeep: '#1E293B', primarySoft: '#E4E8EE' },
    dark: { primary: '#94A3B8', primaryDeep: '#334155', primarySoft: '#1B222C' },
  },
];
