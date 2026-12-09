import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Disc3, FolderPlus, GitBranch, ListMusic, SlidersHorizontal } from 'lucide-react';
import { PhonkAudioEngine } from './audio/PhonkAudioEngine';
import { BuildGuideView } from './components/BuildGuideView';
import { FxStudioView } from './components/FxStudioView';
import { LibraryView } from './components/LibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlayerView } from './components/PlayerView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { BUILT_IN_PHONK_TRACKS, DEFAULT_FX_STATE, FX_PRESETS } from './data/builtInTracks';
import { AppTab, AudioFxState, EqBands, FxPresetId, RepeatMode, Track } from './types/music';
import {
  deleteLocalTrack,
  loadFavoriteIds,
  loadLocalTracks,
  loadSavedFx,
  saveFavoriteIds,
  saveFxState,
  saveLocalTrack,
} from './utils/localLibraryDb';

const FALLBACK_COVERS = BUILT_IN_PHONK_TRACKS.map((t) => t.coverUrl);

async function probeAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 180;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(180);
    };
    audio.src = url;
  });
}

export default function App() {
  const engineRef = useRef<PhonkAudioEngine | null>(null);
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteIds());
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [fx, setFx] = useState<AudioFxState>(() => loadSavedFx());

  const [activeTab, setActiveTab] = useState<AppTab>('player');
  const [desktopRightTab, setDesktopRightTab] = useState<'library' | 'fx' | 'build'>('library');

  const [currentTrackId, setCurrentTrackId] = useState<string>(BUILT_IN_PHONK_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(BUILT_IN_PHONK_TRACKS[0].duration);
  const [volume, setVolume] = useState(0.85);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  // Merge built-in and local tracks with favorite status
  const tracks = useMemo<Track[]>(() => {
    const favSet = new Set(favoriteIds);
    return [...localTracks, ...BUILT_IN_PHONK_TRACKS].map((t) => ({
      ...t,
      isFavorite: favSet.has(t.id),
    }));
  }, [localTracks, favoriteIds]);

  const currentTrack = useMemo(() => {
    return tracks.find((t) => t.id === currentTrackId) ?? tracks[0];
  }, [tracks, currentTrackId]);

  // Load saved local phone audio files from IndexedDB
  useEffect(() => {
    void loadLocalTracks(FALLBACK_COVERS).then((loaded) => {
      if (loaded.length > 0) {
        setLocalTracks(loaded);
      }
    });
  }, []);

  // Initialize audio engine once
  useEffect(() => {
    const engine = new PhonkAudioEngine();
    engine.applyFx(fx);
    engine.setVolume(volume);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync FX changes to audio engine and localStorage
  useEffect(() => {
    engineRef.current?.applyFx(fx);
    saveFxState(fx);
  }, [fx]);

  // Sync volume changes
  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  const playTrackById = useCallback(
    async (track: Track) => {
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      await engineRef.current?.loadAndPlay(track, 0);
      setIsPlaying(true);
    },
    []
  );

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    if (isShuffle && tracks.length > 1) {
      const candidates = tracks.filter((t) => t.id !== currentTrack.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      void playTrackById(next);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = (idx + 1) % tracks.length;
    void playTrackById(tracks[nextIdx]);
  }, [tracks, currentTrack.id, isShuffle, playTrackById]);

  const handlePrev = useCallback(() => {
    if (tracks.length === 0) return;
    if (currentTime > 4) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    void playTrackById(tracks[prevIdx]);
  }, [tracks, currentTrack.id, currentTime, playTrackById]);

  // Bind audio engine callbacks
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.setCallbacks(
      (cur, dur) => {
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      },
      () => {
        if (repeatMode === 'one') {
          void playTrackById(currentTrack);
        } else if (repeatMode === 'all' || tracks.length > 1) {
          handleNext();
        } else {
          setIsPlaying(false);
        }
      }
    );
  }, [repeatMode, currentTrack, tracks.length, playTrackById, handleNext]);

  const handleTogglePlay = useCallback(async () => {
    if (!engineRef.current) return;
    const playing = await engineRef.current.togglePlayPause(currentTrack);
    setIsPlaying(playing);
  }, [currentTrack]);

  // Android / iOS Lock Screen MediaSession Integration
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: `PHONKFLOW · ${currentTrack.style}`,
        artwork: [
          { src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

      navigator.mediaSession.setActionHandler('play', () => void handleTogglePlay());
      navigator.mediaSession.setActionHandler('pause', () => void handleTogglePlay());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          engineRef.current?.seek(details.seekTime);
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Ignore MediaSession errors on unsupported environments
    }
  }, [currentTrack, isPlaying, handleTogglePlay, handlePrev, handleNext]);

  const handleToggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      saveFavoriteIds(next);
      return next;
    });
  };

  const handleImportFiles = async (files: FileList) => {
    const imported: Track[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(file.name)) {
        continue;
      }
      const dur = await probeAudioDuration(file);
      const cover = FALLBACK_COVERS[(localTracks.length + i) % FALLBACK_COVERS.length];
      const saved = await saveLocalTrack(file, dur, cover);
      imported.push(saved);
    }
    if (imported.length > 0) {
      setLocalTracks((prev) => [...imported, ...prev]);
      void playTrackById(imported[0]);
      setActiveTab('player');
    }
  };

  const handleDeleteLocalTrack = async (id: string) => {
    await deleteLocalTrack(id);
    setLocalTracks((prev) => prev.filter((t) => t.id !== id));
    if (currentTrackId === id) {
      void playTrackById(BUILT_IN_PHONK_TRACKS[0]);
    }
  };

  const handleSelectPreset = (presetId: FxPresetId) => {
    setFx({
      preset: presetId,
      ...FX_PRESETS[presetId].state,
    });
  };

  const handleUpdateFx = (partial: Partial<AudioFxState>) => {
    setFx((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateEq = (band: keyof EqBands, value: number) => {
    setFx((prev) => ({
      ...prev,
      eq: {
        ...prev.eq,
        [band]: value,
      },
    }));
  };

  const getFrequencyData = useCallback((out: Uint8Array<ArrayBuffer>) => {
    return engineRef.current?.getFrequencyData(out) ?? false;
  }, []);

  const cycleRepeat = () => {
    setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'));
  };

  const handleDesktopNav = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'player') {
      setDesktopRightTab(tab);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex flex-col">
      <OfflineIndicator />

      {/* Hidden global file picker for Top Bar CTA */}
      <input
        ref={headerFileInputRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleImportFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 single-line links) — Zone 3 (1 primary CTA) */}
      <header className="sticky top-0 z-30 h-14 bg-[#0B0B0D]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('player');
            }}
            className="font-display text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0"
          >
            PHONKFLOW
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <button
              type="button"
              onClick={() => handleDesktopNav('player')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                activeTab === 'player' ? 'text-white underline underline-offset-8 decoration-rose-600' : ''
              }`}
            >
              المشغل
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('library')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                desktopRightTab === 'library' ? 'text-white underline underline-offset-8 decoration-rose-600' : ''
              }`}
            >
              المكتبة
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('fx')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                desktopRightTab === 'fx' ? 'text-white underline underline-offset-8 decoration-rose-600' : ''
              }`}
            >
              المؤثرات
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('build')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                desktopRightTab === 'build' ? 'text-white underline underline-offset-8 decoration-rose-600' : ''
              }`}
            >
              بناء GitHub
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => headerFileInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4 shrink-0" />
              <span>استيراد صوت</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
        {/* Mobile PWA Install Prompt Banner (only renders if installable or iOS Safari) */}
        <div className="mb-4 lg:hidden flex justify-end empty:hidden">
          <PWAInstallButton compact />
        </div>

        {/* Desktop 2-Column Studio Grid / Mobile Single-Tab View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Player Deck: Always visible on desktop, active tab on mobile */}
          <div className={`lg:col-span-5 ${activeTab === 'player' ? 'block' : 'hidden lg:block'}`}>
            <PlayerView
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              isShuffle={isShuffle}
              repeatMode={repeatMode}
              fx={fx}
              getFrequencyData={getFrequencyData}
              onTogglePlay={() => void handleTogglePlay()}
              onPrev={handlePrev}
              onNext={handleNext}
              onSeek={(sec) => {
                engineRef.current?.seek(sec);
                setCurrentTime(sec);
              }}
              onVolumeChange={setVolume}
              onToggleShuffle={() => setIsShuffle((s) => !s)}
              onCycleRepeat={cycleRepeat}
              onToggleFavorite={handleToggleFavorite}
              onSelectPreset={handleSelectPreset}
              onOpenFxTab={() => setActiveTab('fx')}
            />
          </div>

          {/* Right Workspace Panel on Desktop / Dedicated Tabs on Mobile */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Desktop Right Panel Switcher */}
            <div className="hidden lg:flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#141418] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setDesktopRightTab('library')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    desktopRightTab === 'library'
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  المكتبة والمسارات
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopRightTab('fx')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    desktopRightTab === 'fx'
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  المؤثرات والمعادل EQ
                </button>
                <button
                  type="button"
                  onClick={() => setDesktopRightTab('build')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    desktopRightTab === 'build'
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  ملفات GitHub و APK
                </button>
              </div>
              <PWAInstallButton compact />
            </div>

            {/* Library */}
            <div
              className={`${
                activeTab === 'library' ? 'block' : 'hidden'
              } ${desktopRightTab === 'library' ? 'lg:block' : 'lg:hidden'}`}
            >
              <LibraryView
                tracks={tracks}
                currentTrackId={currentTrack.id}
                isPlaying={isPlaying}
                onSelectTrack={(t) => {
                  void playTrackById(t);
                  setActiveTab('player');
                }}
                onToggleFavorite={handleToggleFavorite}
                onImportFiles={handleImportFiles}
                onDeleteLocalTrack={handleDeleteLocalTrack}
              />
            </div>

            {/* FX & EQ Studio */}
            <div
              className={`${
                activeTab === 'fx' ? 'block' : 'hidden'
              } ${desktopRightTab === 'fx' ? 'lg:block' : 'lg:hidden'}`}
            >
              <FxStudioView
                fx={fx}
                onSelectPreset={handleSelectPreset}
                onUpdateFx={handleUpdateFx}
                onUpdateEq={handleUpdateEq}
                onReset={() => setFx(DEFAULT_FX_STATE)}
              />
            </div>

            {/* GitHub Build & Phone Guide */}
            <div
              className={`${
                activeTab === 'build' ? 'block' : 'hidden'
              } ${desktopRightTab === 'build' ? 'lg:block' : 'lg:hidden'}`}
            >
              <BuildGuideView />
            </div>
          </div>
        </div>
      </main>

      {/* Fixed Bottom Tab Bar for Mobile Thumb-Zone Ergonomics (56px height) */}
      <nav
        aria-label="التنقل الرئيسي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0B0B0D]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-4 h-full">
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              activeTab === 'player' ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Disc3 className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">المشغل</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              activeTab === 'library' ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ListMusic className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">المكتبة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fx')}
            className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              activeTab === 'fx' ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">المؤثرات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('build')}
            className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              activeTab === 'build' ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <GitBranch className="w-5 h-5" />
            <span className="text-[11px] font-medium mt-0.5 whitespace-nowrap">GitHub</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
