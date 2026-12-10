import { ThemeConfig, ThemePalette } from '../types/void';

export const BUILT_IN_THEMES: ThemePalette[] = [
  {
    id: 'void_black',
    name: 'Void Black',
    isLight: false,
    bg: '#050505',
    surface: '#111113',
    surface2: '#1A1A1E',
    accent: '#A855F7',
    accent2: '#FF3155',
    text: '#FFFFFF',
    muted: '#A1A1AA',
  },
  {
    id: 'phantom_purple',
    name: 'Phantom Purple',
    isLight: false,
    bg: '#06040A',
    surface: '#120E1B',
    surface2: '#1C162B',
    accent: '#A855F7',
    accent2: '#D946EF',
    text: '#FFFFFF',
    muted: '#B4A9C9',
  },
  {
    id: 'blood_red',
    name: 'Blood Red',
    isLight: false,
    bg: '#070405',
    surface: '#140B0E',
    surface2: '#201116',
    accent: '#FF3155',
    accent2: '#FB7185',
    text: '#FFFFFF',
    muted: '#C2A3AA',
  },
  {
    id: 'cyber_blue',
    name: 'Cyber Blue',
    isLight: false,
    bg: '#050912',
    surface: '#0D1526',
    surface2: '#15223B',
    accent: '#3B82F6',
    accent2: '#06B6D4',
    text: '#FFFFFF',
    muted: '#94A3B8',
  },
  {
    id: 'matrix_green',
    name: 'Matrix Green',
    isLight: false,
    bg: '#040806',
    surface: '#0C1610',
    surface2: '#132319',
    accent: '#10B981',
    accent2: '#34D399',
    text: '#FFFFFF',
    muted: '#9CA3AF',
  },
  {
    id: 'sunset_orange',
    name: 'Sunset Orange',
    isLight: false,
    bg: '#090604',
    surface: '#16100C',
    surface2: '#241912',
    accent: '#F97316',
    accent2: '#EF4444',
    text: '#FFFFFF',
    muted: '#BCAEA4',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    isLight: false,
    bg: '#0E1015',
    surface: '#171A23',
    surface2: '#222633',
    accent: '#818CF8',
    accent2: '#38BDF8',
    text: '#F8FAFC',
    muted: '#94A3B8',
  },
  {
    id: 'minimal_white',
    name: 'Minimal White',
    isLight: true,
    bg: '#F6F7FB',
    surface: '#FFFFFF',
    surface2: '#ECEEF5',
    accent: '#7C3AED',
    accent2: '#E11D48',
    text: '#0F172A',
    muted: '#64748B',
  },
];

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  activeThemeId: 'void_black',
  customAccent: null,
  customBg: null,
  amoledMode: true,
  useGradientBg: true,
  dynamicArtworkBg: true,
  visualizerColorMode: 'theme',
  customVisualizerColor: '#A855F7',
  savedCustomThemes: [],
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(168, 85, 247, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
