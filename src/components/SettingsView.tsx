import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import {
  AppSettings,
  PlayerLayoutId,
  Track,
  VisualizerStyleId,
} from '../types/void';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  tracks: Track[];
  appSettings: AppSettings;
  onUpdateAppSettings: (patch: Partial<AppSettings>) => void;
  onOpenEqualizer: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  tracks,
  appSettings,
  onUpdateAppSettings,
  onOpenEqualizer,
  onExportBackup,
  onImportBackup,
}) => {
  const { t, language, setLanguage } = useI18n();
  const {
    config: themeConfig,
    activeTheme,
    allThemes,
    selectTheme,
    setCustomAccent,
    setCustomBg,
    toggleAmoled,
    toggleGradientBg,
    toggleDynamicArtworkBg,
    setVisualizerColorMode,
    setCustomVisualizerColor,
    saveCustomTheme,
    deleteCustomTheme,
    restoreDefaults,
  } = useTheme();

  const [activeCategory, setActiveCategory] = useState<
    'appearance' | 'audio' | 'library' | 'playback' | 'language' | 'build'
  >('appearance');
  const [customThemeName, setCustomThemeName] = useState('');
  const [excludedInput, setExcludedInput] = useState('');
  const [copiedWorkflow, setCopiedWorkflow] = useState(false);
  const backupRef = useRef<HTMLInputElement | null>(null);

  const categories = [
    { id: 'appearance', label: t.settings.categories.appearance },
    { id: 'audio', label: t.settings.categories.audio },
    { id: 'library', label: t.settings.categories.library },
    { id: 'playback', label: t.settings.categories.playback },
    { id: 'language', label: t.settings.categories.language },
    { id: 'build', label: t.settings.categories.build },
  ] as const;

  const visualizerStyles: VisualizerStyleId[] = [
    'bars',
    'circular',
    'waveform',
    'particles',
    'minimal_eq',
    'spectrum',
  ];

  const playerLayouts: { id: PlayerLayoutId; label: string }[] = [
    { id: 'classic', label: t.player.layouts.classic },
    { id: 'vinyl', label: t.player.layouts.vinyl },
    { id: 'fullart', label: t.player.layouts.fullart },
    { id: 'minimal', label: t.player.layouts.minimal },
    { id: 'neon', label: t.player.layouts.neon },
  ];

  const localFilesCount = tracks.filter((tr) => tr.isLocal).length;
  const totalPlaysCount = tracks.reduce((sum, tr) => sum + tr.playCount, 0);

  const handleSaveTheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customThemeName.trim()) return;
    saveCustomTheme(customThemeName.trim());
    setCustomThemeName('');
  };

  const handleAddExcluded = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = excludedInput.trim();
    if (!clean) return;
    if (!appSettings.excludedFolders.includes(clean)) {
      onUpdateAppSettings({ excludedFolders: [...appSettings.excludedFolders, clean] });
    }
    setExcludedInput('');
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
          {t.settings.title}
        </h1>
        <PWAInstallButton />
      </div>

      {/* Category Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: active ? activeTheme.accent : activeTheme.surface,
                color: active ? '#FFFFFF' : activeTheme.muted,
                border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* APPEARANCE & COMPLETE THEME CUSTOMIZATION ENGINE */}
      {activeCategory === 'appearance' && (
        <div className="flex flex-col gap-5">
          {/* 8 Built-in + Saved Custom Themes */}
          <section
            className="rounded-3xl p-5 flex flex-col gap-4"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: activeTheme.accent }} />
                <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                  {t.settings.themes}
                </h2>
              </div>
              <button
                type="button"
                onClick={restoreDefaults}
                className="inline-flex items-center gap-1.5 text-xs font-medium min-h-[34px] px-2.5 rounded-lg"
                style={{ backgroundColor: activeTheme.surface2, color: activeTheme.muted }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.settings.restoreDefaults}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {allThemes.map((th) => {
                const isSelected = themeConfig.activeThemeId === th.id;
                return (
                  <div
                    key={th.id}
                    className="relative rounded-2xl p-3 flex flex-col gap-2 transition-transform"
                    style={{
                      backgroundColor: th.surface,
                      border: `2px solid ${isSelected ? th.accent : 'var(--void-border)'}`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => selectTheme(th.id)}
                      className="text-start flex flex-col gap-2 w-full"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-white/20"
                          style={{ backgroundColor: th.bg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: th.accent }}
                        />
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: th.accent2 }}
                        />
                      </div>
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: th.text }}
                      >
                        {th.name}
                      </span>
                    </button>

                    {th.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteCustomTheme(th.id)}
                        className="absolute top-2 end-2 text-rose-400 p-1"
                        aria-label="Delete custom theme"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Custom Accent & Background Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: 'var(--void-border)' }}>
              <label className="flex items-center justify-between rounded-xl p-3 cursor-pointer" style={{ backgroundColor: activeTheme.surface2 }}>
                <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                  {t.settings.customAccent}
                </span>
                <input
                  type="color"
                  value={activeTheme.accent}
                  onChange={(e) => setCustomAccent(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl p-3 cursor-pointer" style={{ backgroundColor: activeTheme.surface2 }}>
                <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                  {t.settings.customBg}
                </span>
                <input
                  type="color"
                  value={activeTheme.bg}
                  onChange={(e) => setCustomBg(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { label: t.settings.amoledMode, value: themeConfig.amoledMode, toggle: toggleAmoled },
                { label: t.settings.gradientBg, value: themeConfig.useGradientBg, toggle: toggleGradientBg },
                { label: t.settings.dynamicArtwork, value: themeConfig.dynamicArtworkBg, toggle: toggleDynamicArtworkBg },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className="min-h-[44px] rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-start text-xs font-medium"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                  }}
                >
                  <span className="truncate">{item.label}</span>
                  <span
                    className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: item.value ? activeTheme.accent : activeTheme.surface,
                      color: '#FFFFFF',
                    }}
                  >
                    {item.value && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              ))}
            </div>

            {/* Save Custom Theme */}
            <form onSubmit={handleSaveTheme} className="flex items-center gap-2">
              <input
                type="text"
                value={customThemeName}
                onChange={(e) => setCustomThemeName(e.target.value)}
                placeholder={t.settings.themeNamePlaceholder}
                className="flex-1 min-h-[42px] rounded-xl px-3.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: activeTheme.surface2,
                  color: activeTheme.text,
                  border: '1px solid var(--void-border)',
                }}
              />
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shrink-0"
                style={{ backgroundColor: activeTheme.accent }}
              >
                <Plus className="w-4 h-4" />
                <span>{t.settings.saveCustomTheme}</span>
              </button>
            </form>
          </section>

          {/* Default Player Layout & Visualizer Customization */}
          <section
            className="rounded-3xl p-5 flex flex-col gap-4"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <div>
              <h2 className="text-sm font-semibold mb-2.5" style={{ color: activeTheme.text }}>
                {t.settings.playerLayout}
              </h2>
              <div className="flex flex-wrap gap-2">
                {playerLayouts.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onUpdateAppSettings({ playerLayout: pl.id })}
                    className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium"
                    style={{
                      backgroundColor:
                        appSettings.playerLayout === pl.id
                          ? activeTheme.accent
                          : activeTheme.surface2,
                      color: appSettings.playerLayout === pl.id ? '#FFFFFF' : activeTheme.text,
                    }}
                  >
                    {pl.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold mb-2.5" style={{ color: activeTheme.text }}>
                {t.settings.visualizerStyle}
              </h2>
              <div className="flex flex-wrap gap-2">
                {visualizerStyles.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateAppSettings({
                        visualizer: { ...appSettings.visualizer, style: st },
                      })
                    }
                    className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium capitalize"
                    style={{
                      backgroundColor:
                        appSettings.visualizer.style === st
                          ? activeTheme.accent
                          : activeTheme.surface2,
                      color:
                        appSettings.visualizer.style === st ? '#FFFFFF' : activeTheme.text,
                    }}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl p-3 flex flex-col gap-1.5" style={{ backgroundColor: activeTheme.surface2 }}>
                <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                  {t.settings.visualizerSensitivity} ({appSettings.visualizer.sensitivity.toFixed(1)}x)
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={appSettings.visualizer.sensitivity}
                  onChange={(e) =>
                    onUpdateAppSettings({
                      visualizer: {
                        ...appSettings.visualizer,
                        sensitivity: Number(e.target.value),
                      },
                    })
                  }
                  style={{ accentColor: activeTheme.accent }}
                />
              </div>

              <div className="rounded-xl p-3 flex flex-col gap-1.5" style={{ backgroundColor: activeTheme.surface2 }}>
                <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                  {t.settings.visualizerSpeed} ({appSettings.visualizer.speed.toFixed(1)}x)
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={appSettings.visualizer.speed}
                  onChange={(e) =>
                    onUpdateAppSettings({
                      visualizer: {
                        ...appSettings.visualizer,
                        speed: Number(e.target.value),
                      },
                    })
                  }
                  style={{ accentColor: activeTheme.accent }}
                />
              </div>

              <div className="rounded-xl p-3 flex items-center justify-between gap-2" style={{ backgroundColor: activeTheme.surface2 }}>
                <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                  {t.settings.visualizerColor}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVisualizerColorMode('theme')}
                    className="px-2 py-1 rounded text-[11px]"
                    style={{
                      backgroundColor:
                        themeConfig.visualizerColorMode === 'theme'
                          ? activeTheme.accent
                          : activeTheme.surface,
                      color:
                        themeConfig.visualizerColorMode === 'theme'
                          ? '#FFFFFF'
                          : activeTheme.muted,
                    }}
                  >
                    Theme
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisualizerColorMode('spectrum')}
                    className="px-2 py-1 rounded text-[11px]"
                    style={{
                      backgroundColor:
                        themeConfig.visualizerColorMode === 'spectrum'
                          ? activeTheme.accent
                          : activeTheme.surface,
                      color:
                        themeConfig.visualizerColorMode === 'spectrum'
                          ? '#FFFFFF'
                          : activeTheme.muted,
                    }}
                  >
                    RGB
                  </button>
                  <input
                    type="color"
                    value={themeConfig.customVisualizerColor}
                    onChange={(e) => setCustomVisualizerColor(e.target.value)}
                    className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* AUDIO */}
      {activeCategory === 'audio' && (
        <section
          className="rounded-3xl p-5 flex flex-col gap-4"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <p className="text-sm" style={{ color: activeTheme.muted }}>
            {t.eq.subtitle}
          </p>
          <button
            type="button"
            onClick={onOpenEqualizer}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold text-white"
            style={{ backgroundColor: activeTheme.accent }}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.eq.title}</span>
          </button>
        </section>
      )}

      {/* LIBRARY */}
      {activeCategory === 'library' && (
        <section
          className="rounded-3xl p-5 flex flex-col gap-4"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <button
            type="button"
            onClick={() =>
              onUpdateAppSettings({ autoScanOnStart: !appSettings.autoScanOnStart })
            }
            className="min-h-[46px] rounded-xl px-4 flex items-center justify-between text-sm font-medium"
            style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
          >
            <span>{t.settings.autoScan}</span>
            <span className="font-mono text-xs" style={{ color: activeTheme.accent }}>
              {appSettings.autoScanOnStart ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="rounded-xl p-4 flex flex-col gap-2" style={{ backgroundColor: activeTheme.surface2 }}>
            <div className="flex items-center justify-between text-xs font-medium">
              <span style={{ color: activeTheme.text }}>{t.settings.minDuration}</span>
              <span className="font-mono" style={{ color: activeTheme.accent }}>
                {appSettings.minTrackDurationSec} {t.common.seconds}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={appSettings.minTrackDurationSec}
              onChange={(e) =>
                onUpdateAppSettings({ minTrackDurationSec: Number(e.target.value) })
              }
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold" style={{ color: activeTheme.muted }}>
              {t.settings.excludedFolders}
            </span>
            <form onSubmit={handleAddExcluded} className="flex items-center gap-2">
              <input
                type="text"
                value={excludedInput}
                onChange={(e) => setExcludedInput(e.target.value)}
                placeholder={t.settings.addExcludedFolder}
                className="flex-1 min-h-[40px] rounded-xl px-3 text-xs focus:outline-none"
                style={{
                  backgroundColor: activeTheme.surface2,
                  color: activeTheme.text,
                  border: '1px solid var(--void-border)',
                }}
              />
              <button
                type="submit"
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: activeTheme.accent }}
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {appSettings.excludedFolders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  onClick={() =>
                    onUpdateAppSettings({
                      excludedFolders: appSettings.excludedFolders.filter((f) => f !== folder),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
                  style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
                >
                  <span>{folder}</span>
                  <Trash2 className="w-3 h-3 text-rose-400" />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PLAYBACK */}
      {activeCategory === 'playback' && (
        <section
          className="rounded-3xl p-5 flex flex-col gap-3"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          {[
            {
              label: t.settings.resumePlayback,
              val: appSettings.resumePlayback,
              onClick: () => onUpdateAppSettings({ resumePlayback: !appSettings.resumePlayback }),
            },
            {
              label: t.settings.pauseOnDisconnect,
              val: appSettings.pauseOnDisconnect,
              onClick: () =>
                onUpdateAppSettings({ pauseOnDisconnect: !appSettings.pauseOnDisconnect }),
            },
            {
              label: t.settings.gaplessPlayback,
              val: appSettings.gaplessPlayback,
              onClick: () =>
                onUpdateAppSettings({ gaplessPlayback: !appSettings.gaplessPlayback }),
            },
          ].map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={row.onClick}
              className="min-h-[48px] rounded-xl px-4 flex items-center justify-between text-sm font-medium"
              style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
            >
              <span>{row.label}</span>
              <span className="font-mono text-xs" style={{ color: activeTheme.accent }}>
                {row.val ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </section>
      )}

      {/* MULTI-LANGUAGE SWITCHER */}
      {activeCategory === 'language' && (
        <section
          className="rounded-3xl p-5 flex flex-col gap-4"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4" style={{ color: activeTheme.accent }} />
            <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
              {t.settings.selectLanguage}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className="min-h-[48px] rounded-2xl px-4 flex items-center justify-between text-sm font-semibold transition-colors"
                  style={{
                    backgroundColor: active
                      ? hexToRgba(activeTheme.accent, 0.16)
                      : activeTheme.surface2,
                    color: active ? activeTheme.accent : activeTheme.text,
                    border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
                  }}
                >
                  <span>{lang.nativeName}</span>
                  <span className="text-xs font-mono uppercase">{lang.code}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* APK BUILD & BACKUP & STATS */}
      {activeCategory === 'build' && (
        <div className="flex flex-col gap-4">
          {/* Library Statistics */}
          <section
            className="rounded-3xl p-5 grid grid-cols-3 gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <div>
              <p className="text-xs" style={{ color: activeTheme.muted }}>
                {t.settings.totalTracks}
              </p>
              <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.text }}>
                {tracks.length}
              </p>
            </div>
            <div>
              <p className="text-xs" style={{ color: activeTheme.muted }}>
                {t.settings.localFiles}
              </p>
              <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.accent }}>
                {localFilesCount}
              </p>
            </div>
            <div>
              <p className="text-xs" style={{ color: activeTheme.muted }}>
                {t.settings.totalPlays}
              </p>
              <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.text }}>
                {totalPlaysCount}
              </p>
            </div>
          </section>

          {/* Backup & Restore */}
          <section
            className="rounded-3xl p-5 flex flex-wrap items-center gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <input
              ref={backupRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={onExportBackup}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              <Download className="w-4 h-4" />
              <span>{t.settings.exportBackup}</span>
            </button>
            <button
              type="button"
              onClick={() => backupRef.current?.click()}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-medium"
              style={{
                backgroundColor: activeTheme.surface2,
                color: activeTheme.text,
                border: '1px solid var(--void-border)',
              }}
            >
              <Upload className="w-4 h-4" />
              <span>{t.settings.importBackup}</span>
            </button>
          </section>

          {/* GitHub Actions APK Build Guide */}
          <section
            className="rounded-3xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" style={{ color: activeTheme.accent }} />
                <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                  {t.settings.apkTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText('.github/workflows/build-android-apk.yml');
                  setCopiedWorkflow(true);
                  window.setTimeout(() => setCopiedWorkflow(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg"
                style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
              >
                {copiedWorkflow ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>build-android-apk.yml</span>
              </button>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: activeTheme.muted }}>
              {t.settings.apkDesc}
            </p>
            <ol className="space-y-1.5 text-xs" style={{ color: activeTheme.text }}>
              {t.settings.apkSteps.map((step, i) => (
                <li key={step}>
                  {i + 1}. {step}
                </li>
              ))}
            </ol>
            <div className="pt-2 border-t text-xs" style={{ borderColor: 'var(--void-border)', color: activeTheme.muted }}>
              <strong style={{ color: activeTheme.text }}>{t.settings.aboutTitle}</strong> · {t.settings.aboutDesc}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
