export type ThemeId = 'paper' | 'autumn' | 'night' | 'phosphor';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  label: string;
  description: string;
  themeColor: string;
  isDark: boolean;
}

export const THEMES: readonly ThemeMeta[] = [
  {
    id: 'paper',
    name: 'paper',
    label: '纸感浅色',
    description: 'Warm cotton paper, pine green & autumn amber ink',
    themeColor: '#efece4',
    isDark: false,
  },
  {
    id: 'autumn',
    name: 'autumn',
    label: '秋叶暖暗',
    description: 'Gruvbox-inspired warm charcoal & golden leaf accents',
    themeColor: '#1b1916',
    isDark: true,
  },
  {
    id: 'night',
    name: 'night',
    label: '极夜冷暗',
    description: 'Deep slate night with crisp cyan & emerald highlights',
    themeColor: '#10141d',
    isDark: true,
  },
  {
    id: 'phosphor',
    name: 'phosphor',
    label: '复古绿磷',
    description: 'Classic dark CRT terminal with subtle phosphor glow',
    themeColor: '#0a0f0c',
    isDark: true,
  },
] as const;

export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);

export function isValidTheme(value: string): value is ThemeId {
  return (THEME_IDS as readonly string[]).includes(value);
}

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
