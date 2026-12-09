import React, { useState } from 'react';
import {
  Disc3,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioFxState, FxPresetId, RepeatMode, Track } from '../types/music';
import { FX_PRESETS } from '../data/builtInTracks';
import { AudioVisualizer } from './AudioVisualizer';

interface PlayerViewProps {
  track: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  fx: AudioFxState;
  getFrequencyData: (out: Uint8Array<ArrayBuffer>) => boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (id: string) => void;
  onSelectPreset: (preset: FxPresetId) => void;
  onOpenFxTab: () => void;
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  isShuffle,
  repeatMode,
  fx,
  getFrequencyData,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onSelectPreset,
  onOpenFxTab,
}) => {
  const [imgError, setImgError] = useState(false);

  const safeDuration = Math.max(1, duration || track.duration || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const quickPresets: FxPresetId[] = ['normal', 'slowed', 'speedup', 'basshead'];

  return (
    <section className="flex flex-col gap-5">
      {/* Main Vinyl / Cover Artwork Card */}
      <div className="rounded-3xl bg-[#141418] border border-white/[0.08] p-5 sm:p-6">
        <div className="relative mx-auto w-full max-w-[320px] aspect-square rounded-2xl overflow-hidden bg-[#1C1C22] border border-white/[0.08]">
          {!imgError ? (
            <img
              key={track.coverUrl}
              src={track.coverUrl}
              alt={`غلاف ${track.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#1C1C22] to-[#0B0B0D] p-6 text-center">
              <Disc3 className="w-14 h-14 text-rose-500" />
              <span className="font-display text-lg tracking-wide text-white truncate max-w-full">
                {track.title}
              </span>
            </div>
          )}

          {/* Measured contrast scrim at bottom for visualizer */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
          <div className="absolute inset-x-4 bottom-3 pointer-events-none">
            <AudioVisualizer isPlaying={isPlaying} getFrequencyData={getFrequencyData} />
          </div>
        </div>

        {/* Track Title & Unboxed Metadata */}
        <div className="mt-5 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white truncate">
              {track.title}
            </h1>
            <p className="mt-1 text-sm text-zinc-400 truncate">
              {track.artist}
              <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
              <span>{track.style}</span>
              {track.bpm > 0 && (
                <>
                  <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(track.bpm * fx.speed)} BPM
                  </span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={track.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] transition-colors shrink-0"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                track.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-zinc-400'
              }`}
            />
          </button>
        </div>

        {/* Audio Timeline Scrubber (always LTR for media scrubbing intuition) */}
        <div className="mt-5" dir="ltr">
          <div className="relative h-11 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-rose-600 transition-[width] duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="شريط تقدم المقطع"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-zinc-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(safeDuration)}</span>
          </div>
        </div>

        {/* Transport Controls (Thumb-Friendly >= 48px targets) */}
        <div className="mt-4 flex items-center justify-between gap-2" dir="ltr">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="تشغيل عشوائي"
            aria-pressed={isShuffle}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              isShuffle
                ? 'text-rose-500 bg-rose-500/10'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="المقطع السابق"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl text-zinc-200 hover:text-white hover:bg-white/[0.06] active:scale-95 transition-transform"
          >
            <SkipBack className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            className="h-14 w-14 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-600/25 active:scale-95 transition-transform"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="المقطع التالي"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl text-zinc-200 hover:text-white hover:bg-white/[0.06] active:scale-95 transition-transform"
          >
            <SkipForward className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label="وضع التكرار"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              repeatMode !== 'off'
                ? 'text-rose-500 bg-rose-500/10'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-5 h-5" />
            ) : (
              <Repeat className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Quick FX Mode Selector + Volume */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-400">وضع الصوت السريع</span>
            <button
              type="button"
              onClick={onOpenFxTab}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 min-h-[36px] px-2"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>ضبط المعادل EQ</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {quickPresets.map((presetId) => {
              const active = fx.preset === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => onSelectPreset(presetId)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#1C1C22] text-zinc-300 hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {FX_PRESETS[presetId].labelAr}
                </button>
              );
            })}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3 pt-1" dir="ltr">
            <button
              type="button"
              onClick={() => onVolumeChange(volume > 0 ? 0 : 0.85)}
              aria-label={volume === 0 ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white"
            >
              {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="مستوى الصوت"
              className="flex-1 accent-rose-600 h-2 cursor-pointer"
            />
            <span className="w-10 text-right text-xs font-mono tabular-nums text-zinc-400">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
