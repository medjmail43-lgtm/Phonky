import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Clock,
  Disc3,
  Edit3,
  Heart,
  ListMusic,
  MessageSquareQuote,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import {
  AudioSettingsState,
  PlayerLayoutId,
  RepeatMode,
  Track,
  VisualizerConfig,
} from '../types/void';
import { formatLrcStamp, formatTime, parseLrcLyrics } from '../utils/formatters';
import { VoidVisualizer } from './VoidVisualizer';

interface FullPlayerModalProps {
  open: boolean;
  track: Track;
  queueTracks: Track[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  layout: PlayerLayoutId;
  visualizerConfig: VisualizerConfig;
  audioSettings: AudioSettingsState;
  sleepSecondsLeft: number | null;
  sleepEndOfTrack: boolean;
  getFrequencyData: (out: Uint8Array<ArrayBuffer>) => boolean;
  getTimeDomainData: (out: Uint8Array<ArrayBuffer>) => boolean;
  onClose: () => void;
  onChangeLayout: (layout: PlayerLayoutId) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (id: string) => void;
  onOpenEqualizer: () => void;
  onSaveLyrics: (trackId: string, lyrics: string) => void;
  onPlayQueueIndex: (index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onClearQueue: () => void;
  onSetSleepTimer: (minutes: number | null, endOfTrack?: boolean) => void;
  onSpeedChange: (speed: number) => void;
}

export const FullPlayerModal: React.FC<FullPlayerModalProps> = ({
  open,
  track,
  queueTracks,
  isPlaying,
  currentTime,
  duration,
  volume,
  isShuffle,
  repeatMode,
  layout,
  visualizerConfig,
  audioSettings,
  sleepSecondsLeft,
  sleepEndOfTrack,
  getFrequencyData,
  getTimeDomainData,
  onClose,
  onChangeLayout,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenEqualizer,
  onSaveLyrics,
  onPlayQueueIndex,
  onRemoveFromQueue,
  onClearQueue,
  onSetSleepTimer,
  onSpeedChange,
}) => {
  const { t } = useI18n();
  const { activeTheme, config: themeConfig } = useTheme();

  const [panelMode, setPanelMode] = useState<'artwork' | 'lyrics' | 'queue'>('artwork');
  const [editingLyrics, setEditingLyrics] = useState(false);
  const [lyricsDraft, setLyricsDraft] = useState('');
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const parsedLyrics = useMemo(() => parseLrcLyrics(track.lyrics), [track.lyrics]);

  const activeLyricIndex = useMemo(() => {
    let idx = -1;
    for (let i = 0; i < parsedLyrics.length; i++) {
      if (parsedLyrics[i].time >= 0 && parsedLyrics[i].time <= currentTime + 0.25) {
        idx = i;
      }
    }
    return idx;
  }, [parsedLyrics, currentTime]);

  if (!open) return null;

  const safeDuration = Math.max(1, duration || track.duration || 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  const layouts: { id: PlayerLayoutId; label: string }[] = [
    { id: 'classic', label: t.player.layouts.classic },
    { id: 'vinyl', label: t.player.layouts.vinyl },
    { id: 'fullart', label: t.player.layouts.fullart },
    { id: 'minimal', label: t.player.layouts.minimal },
    { id: 'neon', label: t.player.layouts.neon },
  ];

  const handleShare = async () => {
    const shareText = `${track.title} — ${track.artist} (${track.album}) · VOID MUSIC`;
    try {
      if (navigator.share) {
        await navigator.share({ title: track.title, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        setShareToast(true);
        window.setTimeout(() => setShareToast(false), 2200);
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const handleStampLine = () => {
    const stamp = formatLrcStamp(currentTime);
    setLyricsDraft((prev) => (prev ? `${prev}\n${stamp} ` : `${stamp} `));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto"
      style={{ backgroundColor: activeTheme.bg }}
    >
      {/* Dynamic Artwork Blurred Ambient Backdrop */}
      {themeConfig.dynamicArtworkBg && (
        <div
          className="fixed inset-0 pointer-events-none opacity-25 blur-3xl scale-125"
          style={{
            backgroundImage: `url(${track.coverUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          aria-hidden="true"
        />
      )}

      {/* Full Artwork Layout Overlay */}
      {layout === 'fullart' && panelMode === 'artwork' && (
        <div
          className="fixed inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage: `linear-gradient(to bottom, ${hexToRgba(activeTheme.bg, 0.55)}, ${activeTheme.bg}), url(${track.coverUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          aria-hidden="true"
        />
      )}

      <div className="relative z-10 max-w-2xl w-full mx-auto flex-1 flex flex-col px-5 pt-4 pb-8 gap-4">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{
              backgroundColor: hexToRgba(activeTheme.surface, 0.75),
              color: activeTheme.text,
            }}
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <div className="text-center min-w-0">
            <p className="text-[11px] font-medium" style={{ color: activeTheme.accent }}>
              {t.player.nowPlaying}
            </p>
            <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
              {track.album}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label={t.player.share}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{
              backgroundColor: hexToRgba(activeTheme.surface, 0.75),
              color: activeTheme.text,
            }}
          >
            <Share2 className="w-5 h-5" />
          </button>
        </header>

        {shareToast && (
          <div
            className="self-center px-3.5 py-1.5 rounded-xl text-xs font-medium text-white"
            style={{ backgroundColor: activeTheme.accent }}
          >
            {t.player.shareCopied}
          </div>
        )}

        {/* Layout Selector & Mode Switcher */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5">
            {layouts.map((l) => {
              const active = layout === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    onChangeLayout(l.id);
                    setPanelMode('artwork');
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
                  style={{
                    backgroundColor: active ? activeTheme.accent : hexToRgba(activeTheme.surface, 0.8),
                    color: active ? '#FFFFFF' : activeTheme.muted,
                  }}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Visual Stage: Artwork / Lyrics / Queue */}
        <div className="flex-1 flex flex-col justify-center min-h-[260px]">
          {panelMode === 'artwork' && (
            <div className="flex flex-col items-center gap-4">
              {layout === 'vinyl' ? (
                <div
                  className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-full p-6 flex items-center justify-center shadow-2xl ${
                    isPlaying ? 'animate-vinyl-spin' : ''
                  }`}
                  style={{
                    background: 'radial-gradient(circle, #18181b 25%, #09090b 65%, #1f1f23 100%)',
                    border: `2px solid ${hexToRgba(activeTheme.accent, 0.55)}`,
                    boxShadow: `0 0 36px ${hexToRgba(activeTheme.accent, 0.28)}`,
                  }}
                >
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    className="w-36 h-36 sm:w-40 sm:h-40 rounded-full object-cover border-4 border-black"
                  />
                  <div className="absolute w-5 h-5 rounded-full bg-black border-2 border-zinc-400" />
                </div>
              ) : layout === 'minimal' ? (
                <div className="w-full max-w-sm py-8 flex flex-col items-center gap-4">
                  <VoidVisualizer
                    isPlaying={isPlaying}
                    config={visualizerConfig}
                    getFrequencyData={getFrequencyData}
                    getTimeDomainData={getTimeDomainData}
                    height={140}
                  />
                </div>
              ) : (
                <div
                  className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-3xl overflow-hidden"
                  style={{
                    border:
                      layout === 'neon'
                        ? `2px solid ${activeTheme.accent}`
                        : '1px solid var(--void-border)',
                    boxShadow:
                      layout === 'neon'
                        ? `0 0 38px ${hexToRgba(activeTheme.accent, 0.45)}`
                        : 'none',
                  }}
                >
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {layout !== 'minimal' && (
                <div className="w-full max-w-md">
                  <VoidVisualizer
                    isPlaying={isPlaying}
                    config={visualizerConfig}
                    getFrequencyData={getFrequencyData}
                    getTimeDomainData={getTimeDomainData}
                    height={56}
                  />
                </div>
              )}
            </div>
          )}

          {panelMode === 'lyrics' && (
            <div
              className="rounded-3xl p-5 flex flex-col gap-3 h-72 sm:h-80"
              style={{
                backgroundColor: hexToRgba(activeTheme.surface, 0.85),
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: activeTheme.accent }}>
                  {t.player.karaokeMode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingLyrics((v) => !v);
                    setLyricsDraft(track.lyrics || '');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium min-h-[34px] px-2.5 rounded-lg"
                  style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingLyrics ? t.common.cancel : t.player.editLyrics}</span>
                </button>
              </div>

              {editingLyrics ? (
                <div className="flex-1 flex flex-col gap-2">
                  <textarea
                    value={lyricsDraft}
                    onChange={(e) => setLyricsDraft(e.target.value)}
                    placeholder="[00:12.00] Line text..."
                    className="flex-1 w-full rounded-xl p-3 text-xs font-mono resize-none focus:outline-none"
                    style={{
                      backgroundColor: activeTheme.surface2,
                      color: activeTheme.text,
                      border: '1px solid var(--void-border)',
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStampLine}
                      className="min-h-[38px] px-3 rounded-xl text-xs font-medium"
                      style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
                    >
                      {t.player.syncLine} ({formatTime(currentTime)})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveLyrics(track.id, lyricsDraft);
                        setEditingLyrics(false);
                      }}
                      className="min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white ms-auto"
                      style={{ backgroundColor: activeTheme.accent }}
                    >
                      {t.player.saveLyrics}
                    </button>
                  </div>
                </div>
              ) : parsedLyrics.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 px-4">
                  <MessageSquareQuote className="w-9 h-9" style={{ color: activeTheme.muted }} />
                  <p className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                    {t.player.noLyricsTitle}
                  </p>
                  <p className="text-xs" style={{ color: activeTheme.muted }}>
                    {t.player.noLyricsDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLyricsDraft('');
                      setEditingLyrics(true);
                    }}
                    className="mt-2 min-h-[38px] px-4 rounded-xl text-xs font-semibold text-white"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    {t.player.addLyrics}
                  </button>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2.5 pe-1">
                  {parsedLyrics.map((line, i) => {
                    const isActive = i === activeLyricIndex;
                    return (
                      <button
                        key={`${i}-${line.text}`}
                        type="button"
                        onClick={() => {
                          if (line.time >= 0) onSeek(line.time);
                        }}
                        className="block w-full text-start transition-all"
                        style={{
                          color: isActive ? activeTheme.accent : activeTheme.text,
                          opacity: isActive ? 1 : 0.6,
                          fontSize: isActive ? '1.05rem' : '0.875rem',
                          fontWeight: isActive ? 700 : 400,
                        }}
                      >
                        {line.text}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {panelMode === 'queue' && (
            <div
              className="rounded-3xl p-4 flex flex-col gap-3 h-72 sm:h-80"
              style={{
                backgroundColor: hexToRgba(activeTheme.surface, 0.85),
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: activeTheme.text }}>
                  {t.player.queueTitle} ({queueTracks.length})
                </span>
                {queueTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearQueue}
                    className="text-xs font-medium text-rose-400 min-h-[32px] px-2"
                  >
                    {t.player.clearQueue}
                  </button>
                )}
              </div>

              {queueTracks.length === 0 ? (
                <p className="text-xs text-center my-auto" style={{ color: activeTheme.muted }}>
                  {t.player.emptyQueue}
                </p>
              ) : (
                <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
                  {queueTracks.map((qt, idx) => (
                    <div
                      key={`${qt.id}-${idx}`}
                      className="flex items-center gap-2.5 rounded-xl p-2"
                      style={{
                        backgroundColor:
                          qt.id === track.id
                            ? hexToRgba(activeTheme.accent, 0.16)
                            : activeTheme.surface2,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onPlayQueueIndex(idx)}
                        className="flex-1 flex items-center gap-2.5 min-w-0 text-start"
                      >
                        <img
                          src={qt.coverUrl}
                          alt={qt.title}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate" style={{ color: activeTheme.text }}>
                            {qt.title}
                          </p>
                          <p className="text-[11px] truncate" style={{ color: activeTheme.muted }}>
                            {qt.artist}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFromQueue(idx)}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Track Title & Favorite */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold truncate" style={{ color: activeTheme.text }}>
              {track.title}
            </h1>
            <p className="text-sm truncate mt-0.5" style={{ color: activeTheme.muted }}>
              {track.artist}
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{track.genre}</span>
              {track.bpm > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono">{Math.round(track.bpm * audioSettings.speed)} BPM</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl shrink-0"
            style={{ backgroundColor: hexToRgba(activeTheme.surface, 0.75) }}
          >
            <Heart
              className={`w-5 h-5 ${track.isFavorite ? 'fill-current' : ''}`}
              style={{ color: track.isFavorite ? activeTheme.accent2 : activeTheme.muted }}
            />
          </button>
        </div>

        {/* Scrubber */}
        <div dir="ltr">
          <div className="relative h-9 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full transition-[width] duration-100"
                style={{ width: `${progressPct}%`, backgroundColor: activeTheme.accent }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono" style={{ color: activeTheme.muted }}>
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(safeDuration)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-between gap-2" dir="ltr">
          <button
            type="button"
            onClick={onToggleShuffle}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{
              color: isShuffle ? activeTheme.accent : activeTheme.muted,
              backgroundColor: isShuffle ? hexToRgba(activeTheme.accent, 0.14) : 'transparent',
            }}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl"
            style={{ color: activeTheme.text }}
          >
            <SkipBack className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-xl active:scale-95 transition-transform"
            style={{
              backgroundColor: activeTheme.accent,
              boxShadow: `0 8px 28px ${hexToRgba(activeTheme.accent, 0.45)}`,
            }}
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
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl"
            style={{ color: activeTheme.text }}
          >
            <SkipForward className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
            style={{
              color: repeatMode !== 'off' ? activeTheme.accent : activeTheme.muted,
              backgroundColor:
                repeatMode !== 'off' ? hexToRgba(activeTheme.accent, 0.14) : 'transparent',
            }}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>

        {/* Volume Slider */}
        <div className="flex items-center gap-3" dir="ltr">
          <button
            type="button"
            onClick={() => onVolumeChange(volume > 0 ? 0 : 0.88)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center"
            style={{ color: activeTheme.muted }}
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
            className="flex-1 cursor-pointer"
            style={{ accentColor: activeTheme.accent }}
          />
          <span className="w-10 text-right text-xs font-mono" style={{ color: activeTheme.muted }}>
            {Math.round(volume * 100)}%
          </span>
        </div>

        {/* Bottom Utility Row: Lyrics, Queue, Equalizer, Sleep Timer, Speed */}
        <div className="grid grid-cols-5 gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--void-border)' }}>
          <button
            type="button"
            onClick={() => setPanelMode((m) => (m === 'lyrics' ? 'artwork' : 'lyrics'))}
            className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium"
            style={{
              color: panelMode === 'lyrics' ? activeTheme.accent : activeTheme.muted,
              backgroundColor:
                panelMode === 'lyrics' ? hexToRgba(activeTheme.accent, 0.12) : 'transparent',
            }}
          >
            <MessageSquareQuote className="w-4 h-4" />
            <span>{t.player.lyrics}</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelMode((m) => (m === 'queue' ? 'artwork' : 'queue'))}
            className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium"
            style={{
              color: panelMode === 'queue' ? activeTheme.accent : activeTheme.muted,
              backgroundColor:
                panelMode === 'queue' ? hexToRgba(activeTheme.accent, 0.12) : 'transparent',
            }}
          >
            <ListMusic className="w-4 h-4" />
            <span>{t.player.queue}</span>
          </button>

          <button
            type="button"
            onClick={onOpenEqualizer}
            className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium"
            style={{ color: activeTheme.muted }}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{t.player.equalizer}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSleepMenu((v) => !v)}
            className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium"
            style={{
              color: sleepSecondsLeft !== null || sleepEndOfTrack ? activeTheme.accent : activeTheme.muted,
            }}
          >
            <Clock className="w-4 h-4" />
            <span className="font-mono">
              {sleepSecondsLeft !== null
                ? formatTime(sleepSecondsLeft)
                : sleepEndOfTrack
                  ? '1T'
                  : t.player.sleepTimer}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const speeds = [0.85, 1.0, 1.15, 1.25];
              const idx = speeds.findIndex((s) => Math.abs(s - audioSettings.speed) < 0.05);
              onSpeedChange(speeds[(idx + 1) % speeds.length]);
            }}
            className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium"
            style={{ color: audioSettings.speed !== 1 ? activeTheme.accent : activeTheme.muted }}
          >
            <Disc3 className="w-4 h-4" />
            <span className="font-mono">{audioSettings.speed.toFixed(2)}x</span>
          </button>
        </div>

        {/* Sleep Timer Picker Sheet */}
        {showSleepMenu && (
          <div
            className="rounded-2xl p-3 flex flex-wrap items-center gap-2"
            style={{
              backgroundColor: activeTheme.surface2,
              border: '1px solid var(--void-border)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                onSetSleepTimer(null, false);
                setShowSleepMenu(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{ backgroundColor: activeTheme.surface, color: activeTheme.text }}
            >
              {t.player.sleepOff}
            </button>
            {[15, 30, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  onSetSleepTimer(mins, false);
                  setShowSleepMenu(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-medium"
                style={{ backgroundColor: activeTheme.surface, color: activeTheme.text }}
              >
                {mins} {t.player.sleepMinutes}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onSetSleepTimer(null, true);
                setShowSleepMenu(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{ backgroundColor: activeTheme.accent, color: '#FFFFFF' }}
            >
              {t.player.sleepEndOfTrack}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
