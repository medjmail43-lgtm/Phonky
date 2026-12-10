import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BUILT_IN_THEMES, DEFAULT_THEME_CONFIG, hexToRgba } from './themes';
import { ThemeConfig, ThemePalette } from '../types/void';

const THEME_STORAGE_KEY = 'void_music_theme_config_v1';

interface ThemeContextValue {
  config: ThemeConfig;
  activeTheme: ThemePalette;
  allThemes: ThemePalette[];
  selectTheme: (themeId: string) => void;
  setCustomAccent: (hex: string | null) => void;
  setCustomBg: (hex: string | null) => void;
  toggleAmoled: () => void;
  toggleGradientBg: () => void;
  toggleDynamicArtworkBg: () => void;
  setVisualizerColorMode: (mode: 'theme' | 'custom' | 'spectrum') => void;
  setCustomVisualizerColor: (hex: string) => void;
  saveCustomTheme: (name: string) => void;
  deleteCustomTheme: (id: string) => void;
  restoreDefaults: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadInitialThemeConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      ...DEFAULT_THEME_CONFIG,
      ...parsed,
      savedCustomThemes: Array.isArray(parsed.savedCustomThemes) ? parsed.savedCustomThemes : [],
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<ThemeConfig>(loadInitialThemeConfig);

  const allThemes = useMemo(
    () => [...BUILT_IN_THEMES, ...config.savedCustomThemes],
    [config.savedCustomThemes]
  );

  const activeTheme = useMemo<ThemePalette>(() => {
    const base =
      allThemes.find((t) => t.id === config.activeThemeId) ?? BUILT_IN_THEMES[0];
    const effectiveBg =
      config.customBg ?? (!base.isLight && config.amoledMode ? '#000000' : base.bg);
    const effectiveAccent = config.customAccent ?? base.accent;
    return {
      ...base,
      bg: effectiveBg,
      accent: effectiveAccent,
    };
  }, [allThemes, config.activeThemeId, config.customAccent, config.customBg, config.amoledMode]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme.isLight) {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    } else {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    }

    root.style.setProperty('--void-bg', activeTheme.bg);
    root.style.setProperty('--void-surface', activeTheme.surface);
    root.style.setProperty('--void-surface-2', activeTheme.surface2);
    root.style.setProperty('--void-accent', activeTheme.accent);
    root.style.setProperty('--void-accent-2', activeTheme.accent2);
    root.style.setProperty('--void-text', activeTheme.text);
    root.style.setProperty('--void-muted', activeTheme.muted);
    root.style.setProperty(
      '--void-border',
      activeTheme.isLight ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.08)'
    );
    root.style.setProperty('--void-glow', hexToRgba(activeTheme.accent, 0.28));

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', activeTheme.bg);
    }
  }, [activeTheme]);

  const value: ThemeContextValue = {
    config,
    activeTheme,
    allThemes,
    selectTheme: (themeId) =>
      setConfig((prev) => ({
        ...prev,
        activeThemeId: themeId,
        customAccent: null,
        customBg: null,
      })),
    setCustomAccent: (hex) => setConfig((prev) => ({ ...prev, customAccent: hex })),
    setCustomBg: (hex) => setConfig((prev) => ({ ...prev, customBg: hex })),
    toggleAmoled: () => setConfig((prev) => ({ ...prev, amoledMode: !prev.amoledMode })),
    toggleGradientBg: () =>
      setConfig((prev) => ({ ...prev, useGradientBg: !prev.useGradientBg })),
    toggleDynamicArtworkBg: () =>
      setConfig((prev) => ({ ...prev, dynamicArtworkBg: !prev.dynamicArtworkBg })),
    setVisualizerColorMode: (mode) =>
      setConfig((prev) => ({ ...prev, visualizerColorMode: mode })),
    setCustomVisualizerColor: (hex) =>
      setConfig((prev) => ({ ...prev, customVisualizerColor: hex, visualizerColorMode: 'custom' })),
    saveCustomTheme: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newTheme: ThemePalette = {
        ...activeTheme,
        id: `custom_${Date.now()}`,
        name: trimmed,
        isCustom: true,
      };
      setConfig((prev) => ({
        ...prev,
        activeThemeId: newTheme.id,
        savedCustomThemes: [...prev.savedCustomThemes, newTheme],
      }));
    },
    deleteCustomTheme: (id) =>
      setConfig((prev) => ({
        ...prev,
        activeThemeId: prev.activeThemeId === id ? 'void_black' : prev.activeThemeId,
        savedCustomThemes: prev.savedCustomThemes.filter((t) => t.id !== id),
      })),
    restoreDefaults: () => setConfig(DEFAULT_THEME_CONFIG),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
