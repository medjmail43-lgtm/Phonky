import React, { useState } from 'react';
import { Check, Plus, RotateCcw, Sliders, Trash2, X } from 'lucide-react';
import { BUILT_IN_EQ_PRESETS, DEFAULT_AUDIO_SETTINGS, EQ_BAND_LABELS } from '../data/presetsAndTracks';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import { AudioSettingsState, EqualizerPreset } from '../types/void';

interface EqualizerModalProps {
  open: boolean;
  audioSettings: AudioSettingsState;
  customPresets: EqualizerPreset[];
  onClose: () => void;
  onUpdateAudio: (patch: Partial<AudioSettingsState>) => void;
  onSelectPreset: (preset: EqualizerPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
}

export const EqualizerModal: React.FC<EqualizerModalProps> = ({
  open,
  audioSettings,
  customPresets,
  onClose,
  onUpdateAudio,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}) => {
  const { t } = useI18n();
  const { activeTheme } = useTheme();
  const [presetName, setPresetName] = useState('');

  if (!open) return null;

  const allPresets = [...BUILT_IN_EQ_PRESETS, ...customPresets];

  const handleBandChange = (idx: number, val: number) => {
    const next = [...audioSettings.eqBands];
    next[idx] = val;
    onUpdateAudio({ eqBands: next, activePresetId: 'custom_manual' });
  };

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSaveCustomPreset(presetName.trim());
    setPresetName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4">
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 flex flex-col gap-5"
        style={{
          backgroundColor: activeTheme.surface,
          border: '1px solid var(--void-border)',
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: hexToRgba(activeTheme.accent, 0.16) }}
            >
              <Sliders className="w-5 h-5" style={{ color: activeTheme.accent }} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold" style={{ color: activeTheme.text }}>
                {t.eq.title}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: activeTheme.muted }}>
                {t.eq.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateAudio(DEFAULT_AUDIO_SETTINGS)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
              style={{
                backgroundColor: activeTheme.surface2,
                color: activeTheme.text,
                border: '1px solid var(--void-border)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.eq.reset}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              style={{
                backgroundColor: activeTheme.surface2,
                color: activeTheme.text,
              }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Presets Carousel */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold" style={{ color: activeTheme.muted }}>
            {t.eq.presets}
          </span>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {allPresets.map((preset) => {
              const active = audioSettings.activePresetId === preset.id;
              return (
                <div key={preset.id} className="inline-flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: active ? activeTheme.accent : activeTheme.surface2,
                      color: active ? '#FFFFFF' : activeTheme.text,
                      border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
                    }}
                  >
                    {preset.name}
                    {preset.isCustom && (
                      <span className="ms-1.5 opacity-75">· {t.eq.customBadge}</span>
                    )}
                  </button>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      aria-label={t.eq.deletePreset}
                      className="min-h-[38px] px-2 text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 10-Band Graphic Equalizer */}
        <section
          className="rounded-2xl p-4 flex flex-col gap-4"
          style={{
            backgroundColor: activeTheme.surface2,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold" style={{ color: activeTheme.text }}>
              {t.eq.enableEq}
            </span>
            <button
              type="button"
              onClick={() => onUpdateAudio({ eqEnabled: !audioSettings.eqEnabled })}
              className="min-h-[34px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: audioSettings.eqEnabled ? activeTheme.accent : activeTheme.surface,
                color: audioSettings.eqEnabled ? '#FFFFFF' : activeTheme.muted,
              }}
            >
              {audioSettings.eqEnabled && <Check className="w-3.5 h-3.5" />}
              <span>{audioSettings.eqEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 pt-1" dir="ltr">
            {EQ_BAND_LABELS.map((label, idx) => {
              const val = audioSettings.eqBands[idx] ?? 0;
              return (
                <div key={label} className="flex flex-col items-center gap-2">
                  <span
                    className="text-[11px] font-mono"
                    style={{ color: val !== 0 ? activeTheme.accent : activeTheme.muted }}
                  >
                    {val > 0 ? `+${val}` : val}
                  </span>
                  <div className="h-28 flex items-center justify-center">
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={1}
                      disabled={!audioSettings.eqEnabled}
                      value={val}
                      onChange={(e) => handleBandChange(idx, Number(e.target.value))}
                      aria-label={`${label} Hz`}
                      className="w-24 -rotate-90 cursor-pointer accent-purple-500 disabled:opacity-40"
                      style={{ accentColor: activeTheme.accent }}
                    />
                  </div>
                  <span className="text-[11px] font-mono" style={{ color: activeTheme.muted }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bass Boost & Virtualizer & FX */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Bass Boost */}
          <div
            className="rounded-2xl p-4 flex flex-col gap-2.5"
            style={{
              backgroundColor: activeTheme.surface2,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.bassBoost}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateAudio({ bassBoostEnabled: !audioSettings.bassBoostEnabled })
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                style={{
                  backgroundColor: audioSettings.bassBoostEnabled
                    ? activeTheme.accent
                    : activeTheme.surface,
                  color: audioSettings.bassBoostEnabled ? '#FFFFFF' : activeTheme.muted,
                }}
              >
                {audioSettings.bassBoostEnabled ? `+${audioSettings.bassBoost} dB` : 'OFF'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              disabled={!audioSettings.bassBoostEnabled}
              value={audioSettings.bassBoost}
              onChange={(e) => onUpdateAudio({ bassBoost: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          {/* Virtualizer */}
          <div
            className="rounded-2xl p-4 flex flex-col gap-2.5"
            style={{
              backgroundColor: activeTheme.surface2,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.virtualizer}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateAudio({ virtualizerEnabled: !audioSettings.virtualizerEnabled })
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                style={{
                  backgroundColor: audioSettings.virtualizerEnabled
                    ? activeTheme.accent
                    : activeTheme.surface,
                  color: audioSettings.virtualizerEnabled ? '#FFFFFF' : activeTheme.muted,
                }}
              >
                {audioSettings.virtualizerEnabled
                  ? `${Math.round(audioSettings.virtualizer * 100)}%`
                  : 'OFF'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={!audioSettings.virtualizerEnabled}
              value={audioSettings.virtualizer}
              onChange={(e) => onUpdateAudio({ virtualizer: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          {/* Hall Reverb */}
          <div
            className="rounded-2xl p-4 flex flex-col gap-2"
            style={{
              backgroundColor: activeTheme.surface2,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.reverb}
              </span>
              <span className="font-mono" style={{ color: activeTheme.muted }}>
                {Math.round(audioSettings.reverbMix * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.85}
              step={0.02}
              value={audioSettings.reverbMix}
              onChange={(e) => onUpdateAudio({ reverbMix: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          {/* Analog Saturation */}
          <div
            className="rounded-2xl p-4 flex flex-col gap-2"
            style={{
              backgroundColor: activeTheme.surface2,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.saturation}
              </span>
              <span className="font-mono" style={{ color: activeTheme.muted }}>
                {Math.round(audioSettings.saturation * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audioSettings.saturation}
              onChange={(e) => onUpdateAudio({ saturation: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>
        </div>

        {/* Speed, Balance, Crossfade, Normalization */}
        <div
          className="rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4"
          style={{
            backgroundColor: activeTheme.surface2,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.playbackSpeed}
              </span>
              <span className="font-mono" style={{ color: activeTheme.accent }}>
                {audioSettings.speed.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.02}
              value={audioSettings.speed}
              onChange={(e) => onUpdateAudio({ speed: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
            <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: activeTheme.muted }}>
              <input
                type="checkbox"
                checked={audioSettings.preservePitch}
                onChange={(e) => onUpdateAudio({ preservePitch: e.target.checked })}
                style={{ accentColor: activeTheme.accent }}
              />
              <span>{t.eq.preservePitch}</span>
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.balance}
              </span>
              <span className="font-mono" style={{ color: activeTheme.muted }}>
                {audioSettings.balance === 0
                  ? 'CENTER'
                  : audioSettings.balance < 0
                    ? `L ${Math.abs(Math.round(audioSettings.balance * 100))}%`
                    : `R ${Math.round(audioSettings.balance * 100)}%`}
              </span>
            </div>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={audioSettings.balance}
              onChange={(e) => onUpdateAudio({ balance: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: activeTheme.text }}>
                {t.eq.crossfade}
              </span>
              <span className="font-mono" style={{ color: activeTheme.muted }}>
                {audioSettings.crossfadeSeconds.toFixed(1)} {t.common.seconds}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={audioSettings.crossfadeSeconds}
              onChange={(e) => onUpdateAudio({ crossfadeSeconds: Number(e.target.value) })}
              className="w-full cursor-pointer"
              style={{ accentColor: activeTheme.accent }}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: activeTheme.text }}>
              {t.eq.normalize}
            </span>
            <button
              type="button"
              onClick={() => onUpdateAudio({ normalizeVolume: !audioSettings.normalizeVolume })}
              className="min-h-[34px] px-3 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: audioSettings.normalizeVolume
                  ? activeTheme.accent
                  : activeTheme.surface,
                color: audioSettings.normalizeVolume ? '#FFFFFF' : activeTheme.muted,
              }}
            >
              {audioSettings.normalizeVolume ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Save Custom Preset */}
        <form onSubmit={handleCreatePreset} className="flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t.eq.presetNamePlaceholder}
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
            <span>{t.eq.savePreset}</span>
          </button>
        </form>

        <p className="text-[11px]" style={{ color: activeTheme.muted }}>
          {t.eq.deviceNote}
        </p>
      </div>
    </div>
  );
};
