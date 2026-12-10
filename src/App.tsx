import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  FolderSearch,
  Home,
  Library,
  ListMusic,
  Pause,
  Play,
  Search,
  Settings,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import { VoidAudioEngine } from './audio/VoidAudioEngine';
import { EqualizerModal } from './components/EqualizerModal';
import { FullPlayerModal } from './components/FullPlayerModal';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlaylistsView } from './components/PlaylistsView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { BUILT_IN_STUDIO_TRACKS } from './data/presetsAndTracks';
import { useI18n } from './i18n/I18nContext';
import { useTheme } from './theme/ThemeContext';
import { hexToRgba } from './theme/themes';
import {
  AppSettings,
  AudioSettingsState,
  EqualizerPreset,
  LibrarySortBy,
  LibrarySubTab,
  NavTab,
  PlayerLayoutId,
  Playlist,
  RepeatMode,
  Track,
} from './types/void';
import {
  deleteLocalTrack,
  exportFullBackupJson,
  importFullBackupJson,
  importLocalAudioFiles,
  loadAppSettings,
  loadAudioSettings,
  loadCustomPresets,
  loadDeletedPlaylists,
  loadFavorites,
  loadLastTrackId,
  loadLocalTracks,
  loadPlaylists,
  loadPlayStats,
  loadSearchHistory,
  loadTrackMetaOverrides,
  saveAppSettings,
  saveAudioSettings,
  saveCustomPresets,
  saveDeletedPlaylists,
  saveFavorites,
  saveLastTrackId,
  savePlaylists,
  savePlayStats,
  saveSearchHistory,
  saveTrackMetaOverrides,
  updateLocalTrackRecord,
} from './utils/voidDb';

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
  const { t } = useI18n();
  const { activeTheme, config: themeConfig } = useTheme();

  const engineRef = useRef<VoidAudioEngine | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const folderPickerRef = useRef<HTMLInputElement | null>(null);

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>('songs');
  const [libraryGroupFilter, setLibraryGroupFilter] = useState<string | null>(null);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [equalizerOpen, setEqualizerOpen] = useState(false);

  // Persistent Data State
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [deletedPlaylists, setDeletedPlaylists] = useState<Playlist[]>(() => loadDeletedPlaylists());
  const [audioSettings, setAudioSettings] = useState<AudioSettingsState>(() => loadAudioSettings());
  const [customPresets, setCustomPresets] = useState<EqualizerPreset[]>(() => loadCustomPresets());
  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [metaOverrides, setMetaOverrides] = useState(() => loadTrackMetaOverrides());
  const [playStats, setPlayStats] = useState(() => loadPlayStats());

  // Playback State
  const [currentTrackId, setCurrentTrackId] = useState<string>(() =>
    appSettings.resumePlayback ? loadLastTrackId() : BUILT_IN_STUDIO_TRACKS[0].id
  );
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(BUILT_IN_STUDIO_TRACKS[0].duration);
  const [volume, setVolume] = useState(0.88);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  // Scanning & Sleep Timer
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatusText, setScanStatusText] = useState<string | null>(null);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);

  // Merged Tracks with Favorites, Play Stats, and Metadata Overrides
  const tracks = useMemo<Track[]>(() => {
    const favSet = new Set(favorites);
    return [...localTracks, ...BUILT_IN_STUDIO_TRACKS].map((tr) => {
      const ov = metaOverrides[tr.id];
      const st = playStats[tr.id];
      return {
        ...tr,
        title: ov?.title ?? tr.title,
        artist: ov?.artist ?? tr.artist,
        album: ov?.album ?? tr.album,
        genre: ov?.genre ?? tr.genre,
        lyrics: ov?.lyrics ?? tr.lyrics,
        coverUrl: ov?.coverUrl ?? tr.coverUrl,
        isFavorite: favSet.has(tr.id),
        playCount: st?.playCount ?? tr.playCount,
        lastPlayedAt: st?.lastPlayedAt ?? tr.lastPlayedAt,
      };
    });
  }, [localTracks, favorites, metaOverrides, playStats]);

  const currentTrack = useMemo(
    () => tracks.find((tr) => tr.id === currentTrackId) ?? tracks[0],
    [tracks, currentTrackId]
  );

  const queueTracks = useMemo(() => {
    const map = new Map(tracks.map((tr) => [tr.id, tr]));
    const activeIds = queueIds.length > 0 ? queueIds : tracks.map((tr) => tr.id);
    return activeIds.map((id) => map.get(id)).filter((x): x is Track => !!x);
  }, [tracks, queueIds]);

  // Initial Load of IndexedDB Local Audio Files
  useEffect(() => {
    void loadLocalTracks().then((loaded) => {
      if (loaded.length > 0) {
        setLocalTracks(loaded);
      }
    });
  }, []);

  // Initialize VoidAudioEngine once
  useEffect(() => {
    const engine = new VoidAudioEngine();
    engine.applySettings(audioSettings);
    engine.setVolume(volume);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync AudioSettings & Persistence
  useEffect(() => {
    engineRef.current?.applySettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    saveAppSettings(appSettings);
  }, [appSettings]);

  useEffect(() => {
    saveLastTrackId(currentTrack.id);
  }, [currentTrack.id]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepSecondsLeft === null) return;
    const id = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          engineRef.current?.pause();
          setIsPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepSecondsLeft]);

  // Headphone / Audio Device Disconnect Handling
  useEffect(() => {
    if (!appSettings.pauseOnDisconnect || !navigator.mediaDevices) return;
    const handleDeviceChange = () => {
      if (isPlaying) {
        engineRef.current?.pause();
        setIsPlaying(false);
      }
    };
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
  }, [appSettings.pauseOnDisconnect, isPlaying]);

  const recordPlay = useCallback((trackId: string) => {
    setPlayStats((prev) => {
      const cur = prev[trackId] ?? { playCount: 0, lastPlayedAt: 0 };
      const next = {
        ...prev,
        [trackId]: { playCount: cur.playCount + 1, lastPlayedAt: Date.now() },
      };
      savePlayStats(next);
      return next;
    });
  }, []);

  const playTrack = useCallback(
    async (track: Track) => {
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      await engineRef.current?.loadAndPlay(track, 0);
      setIsPlaying(true);
      recordPlay(track.id);
    },
    [recordPlay]
  );

  const handleNext = useCallback(() => {
    const activeList = queueTracks.length > 0 ? queueTracks : tracks;
    if (activeList.length === 0) return;

    if (isShuffle && activeList.length > 1) {
      const candidates = activeList.filter((tr) => tr.id !== currentTrack.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      void playTrack(next);
      return;
    }

    const idx = activeList.findIndex((tr) => tr.id === currentTrack.id);
    const nextIdx = (idx + 1) % activeList.length;
    void playTrack(activeList[nextIdx]);
  }, [queueTracks, tracks, isShuffle, currentTrack.id, playTrack]);

  const handlePrev = useCallback(() => {
    const activeList = queueTracks.length > 0 ? queueTracks : tracks;
    if (activeList.length === 0) return;
    if (currentTime > 4) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    const idx = activeList.findIndex((tr) => tr.id === currentTrack.id);
    const prevIdx = (idx - 1 + activeList.length) % activeList.length;
    void playTrack(activeList[prevIdx]);
  }, [queueTracks, tracks, currentTime, currentTrack.id, playTrack]);

  // Audio Engine Time & End Callbacks
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCallbacks(
      (cur, dur) => {
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      },
      () => {
        if (sleepEndOfTrack) {
          setSleepEndOfTrack(false);
          setIsPlaying(false);
          return;
        }
        if (repeatMode === 'one') {
          void playTrack(currentTrack);
        } else if (repeatMode === 'all' || queueTracks.length > 1) {
          handleNext();
        } else {
          setIsPlaying(false);
        }
      }
    );
  }, [repeatMode, sleepEndOfTrack, currentTrack, queueTracks.length, playTrack, handleNext]);

  const handleTogglePlay = useCallback(async () => {
    if (!engineRef.current) return;
    const playing = await engineRef.current.togglePlayPause(currentTrack);
    setIsPlaying(playing);
  }, [currentTrack]);

  // MediaSession API (Notification + Lockscreen + Bluetooth Controls)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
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
      // Ignore MediaSession errors
    }
  }, [currentTrack, isPlaying, handleTogglePlay, handlePrev, handleNext]);

  // Local Audio File / Folder Scanner
  const handleScanFiles = async (files: FileList) => {
    setIsScanning(true);
    setScanStatusText(null);
    try {
      const result = await importLocalAudioFiles(
        files,
        appSettings.minTrackDurationSec,
        appSettings.excludedFolders,
        probeAudioDuration
      );
      if (result.imported.length > 0) {
        setLocalTracks((prev) => [...result.imported, ...prev]);
        void playTrack(result.imported[0]);
      }
      setScanStatusText(
        `+${result.imported.length} ${t.library.foundTracks}`
      );
      window.setTimeout(() => setScanStatusText(null), 4000);
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescan = async () => {
    setIsScanning(true);
    const loaded = await loadLocalTracks();
    setLocalTracks(loaded);
    setIsScanning(false);
    setScanStatusText(`${loaded.length + BUILT_IN_STUDIO_TRACKS.length} ${t.library.foundTracks}`);
    window.setTimeout(() => setScanStatusText(null), 3000);
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const handleDeleteLocalTrack = async (id: string) => {
    await deleteLocalTrack(id);
    setLocalTracks((prev) => prev.filter((tr) => tr.id !== id));
    if (currentTrackId === id) {
      void playTrack(BUILT_IN_STUDIO_TRACKS[0]);
    }
  };

  const handleUpdateTrackMeta = async (
    id: string,
    patch: { title: string; artist: string; album: string; genre: string; coverUrl?: string }
  ) => {
    if (id.startsWith('local-')) {
      await updateLocalTrackRecord(id, {
        title: patch.title,
        artist: patch.artist,
        album: patch.album,
        genre: patch.genre,
        customCoverDataUrl: patch.coverUrl,
      });
    }
    setMetaOverrides((prev) => {
      const next = { ...prev, [id]: { ...(prev[id] || {}), ...patch } };
      saveTrackMetaOverrides(next);
      return next;
    });
  };

  const handleSaveLyrics = async (trackId: string, lyrics: string) => {
    if (trackId.startsWith('local-')) {
      await updateLocalTrackRecord(trackId, { lyrics });
    }
    setMetaOverrides((prev) => {
      const next = { ...prev, [trackId]: { ...(prev[trackId] || {}), lyrics } };
      saveTrackMetaOverrides(next);
      return next;
    });
  };

  // Playlist CRUD
  const handleCreatePlaylist = (name: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const next = [newPl, ...playlists];
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleRenamePlaylist = (id: string, name: string) => {
    const next = playlists.map((p) =>
      p.id === id ? { ...p, name, updatedAt: Date.now() } : p
    );
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleDeletePlaylist = (id: string) => {
    const target = playlists.find((p) => p.id === id);
    const next = playlists.filter((p) => p.id !== id);
    setPlaylists(next);
    savePlaylists(next);
    if (target) {
      const nextDel = [{ ...target, deletedAt: Date.now() }, ...deletedPlaylists];
      setDeletedPlaylists(nextDel);
      saveDeletedPlaylists(nextDel);
    }
  };

  const handleRestorePlaylist = (id: string) => {
    const target = deletedPlaylists.find((p) => p.id === id);
    const nextDel = deletedPlaylists.filter((p) => p.id !== id);
    setDeletedPlaylists(nextDel);
    saveDeletedPlaylists(nextDel);
    if (target) {
      const { deletedAt: _d, ...restored } = target;
      const next = [restored, ...playlists];
      setPlaylists(next);
      savePlaylists(next);
    }
  };

  const handleAddToPlaylist = (playlistId: string, trackIds: string[]) => {
    const next = playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const merged = Array.from(new Set([...p.trackIds, ...trackIds]));
      return { ...p, trackIds: merged, updatedAt: Date.now() };
    });
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleRemoveFromPlaylist = (playlistId: string, trackId: string) => {
    const next = playlists.map((p) =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
        : p
    );
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleReorderPlaylist = (playlistId: string, idx: number, dir: 'up' | 'down') => {
    const next = playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const arr = [...p.trackIds];
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= arr.length) return p;
      [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
      return { ...p, trackIds: arr, updatedAt: Date.now() };
    });
    setPlaylists(next);
    savePlaylists(next);
  };

  // Backup Export / Import
  const handleExportBackup = () => {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `void-music-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string) => {
    if (importFullBackupJson(jsonText)) {
      setPlaylists(loadPlaylists());
      setFavorites(loadFavorites());
      setAudioSettings(loadAudioSettings());
      setCustomPresets(loadCustomPresets());
      setAppSettings(loadAppSettings());
    }
  };

  const getFrequencyData = useCallback(
    (out: Uint8Array<ArrayBuffer>) => engineRef.current?.getFrequencyData(out) ?? false,
    []
  );
  const getTimeDomainData = useCallback(
    (out: Uint8Array<ArrayBuffer>) => engineRef.current?.getTimeDomainData(out) ?? false,
    []
  );

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'library', label: t.nav.library, icon: Library },
    { id: 'playlists', label: t.nav.playlists, icon: ListMusic },
    { id: 'search', label: t.nav.search, icon: Search },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const gradientStyle = themeConfig.useGradientBg
    ? {
        backgroundImage: `radial-gradient(circle at 12% 0%, ${hexToRgba(activeTheme.accent, 0.14)}, transparent 42%), radial-gradient(circle at 90% 100%, ${hexToRgba(activeTheme.accent2, 0.1)}, transparent 42%)`,
      }
    : undefined;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: activeTheme.bg,
        color: activeTheme.text,
        ...gradientStyle,
      }}
    >
      <OfflineIndicator />

      {/* Hidden File & Folder Scanners */}
      <input
        ref={filePickerRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleScanFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />
      <input
        ref={folderPickerRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleScanFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (5 single-line nav links on desktop) — Zone 3 (1 primary CTA) */}
      <header
        className="sticky top-0 z-30 h-14 backdrop-blur-md border-b"
        style={{
          backgroundColor: hexToRgba(activeTheme.bg, 0.88),
          borderColor: 'var(--void-border)',
        }}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('home');
            }}
            className="font-display text-xl font-bold tracking-wider whitespace-nowrap shrink-0"
            style={{ color: activeTheme.text }}
          >
            VOID MUSIC
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="min-h-[44px] whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    color: active ? activeTheme.text : activeTheme.muted,
                    textDecoration: active ? 'underline' : 'none',
                    textUnderlineOffset: '8px',
                    textDecorationColor: activeTheme.accent,
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => filePickerRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: activeTheme.accent }}
            >
              <FolderSearch className="w-4 h-4 shrink-0" />
              <span>{t.library.addAudioFiles}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-36 lg:pb-24">
        {activeTab === 'home' && (
          <HomeView
            tracks={tracks}
            playlists={playlists}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayTrack={(tr) => void playTrack(tr)}
            onTogglePlay={() => void handleTogglePlay()}
            onOpenFullPlayer={() => setFullPlayerOpen(true)}
            onScanFolder={() => folderPickerRef.current?.click()}
            onImportFiles={() => filePickerRef.current?.click()}
            onOpenPlaylist={(plId) => {
              setActivePlaylistId(plId);
              setActiveTab('playlists');
            }}
            onOpenLibrarySubTab={(sub, filter) => {
              setLibrarySubTab(sub);
              setLibraryGroupFilter(filter ?? null);
              setActiveTab('library');
            }}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            tracks={tracks}
            playlists={playlists}
            currentTrackId={currentTrack.id}
            isPlaying={isPlaying}
            isScanning={isScanning}
            scanStatusText={scanStatusText}
            subTab={librarySubTab}
            activeGroupFilter={libraryGroupFilter}
            sortBy={appSettings.librarySortBy}
            sortAsc={appSettings.librarySortAsc}
            onChangeSubTab={(tab, filter) => {
              setLibrarySubTab(tab);
              setLibraryGroupFilter(filter ?? null);
            }}
            onChangeSort={(sortBy: LibrarySortBy) =>
              setAppSettings((prev) => ({
                ...prev,
                librarySortBy: sortBy,
                librarySortAsc: prev.librarySortBy === sortBy ? !prev.librarySortAsc : true,
              }))
            }
            onPlayTrack={(tr) => void playTrack(tr)}
            onToggleFavorite={handleToggleFavorite}
            onAddToQueue={(ids) => setQueueIds((prev) => [...prev, ...ids])}
            onAddToPlaylist={handleAddToPlaylist}
            onDeleteLocalTrack={(id) => void handleDeleteLocalTrack(id)}
            onUpdateTrackMeta={(id, patch) => void handleUpdateTrackMeta(id, patch)}
            onScanFolder={() => folderPickerRef.current?.click()}
            onImportFiles={() => filePickerRef.current?.click()}
            onRescan={() => void handleRescan()}
          />
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            tracks={tracks}
            playlists={playlists}
            deletedPlaylists={deletedPlaylists}
            activePlaylistId={activePlaylistId}
            onSelectPlaylist={setActivePlaylistId}
            onCreatePlaylist={handleCreatePlaylist}
            onRenamePlaylist={handleRenamePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRestorePlaylist={handleRestorePlaylist}
            onRemoveTrackFromPlaylist={handleRemoveFromPlaylist}
            onReorderPlaylistTrack={handleReorderPlaylist}
            onPlayPlaylist={(list) => {
              if (list.length === 0) return;
              setQueueIds(list.map((tr) => tr.id));
              void playTrack(list[0]);
            }}
            onPlayTrack={(tr) => void playTrack(tr)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            tracks={tracks}
            playlists={playlists}
            searchHistory={searchHistory}
            onSaveSearchTerm={(term) => {
              const next = [term, ...searchHistory.filter((h) => h !== term)].slice(0, 10);
              setSearchHistory(next);
              saveSearchHistory(next);
            }}
            onClearSearchHistory={() => {
              setSearchHistory([]);
              saveSearchHistory([]);
            }}
            onPlayTrack={(tr) => void playTrack(tr)}
            onOpenPlaylist={(plId) => {
              setActivePlaylistId(plId);
              setActiveTab('playlists');
            }}
            onOpenLibraryGroup={(tab, group) => {
              setLibrarySubTab(tab);
              setLibraryGroupFilter(group);
              setActiveTab('library');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            tracks={tracks}
            appSettings={appSettings}
            onUpdateAppSettings={(patch) =>
              setAppSettings((prev) => ({ ...prev, ...patch }))
            }
            onOpenEqualizer={() => setEqualizerOpen(true)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      {/* Persistent Mini-Player (Docked above bottom nav on mobile, bottom bar on desktop) */}
      <div
        className="fixed bottom-14 lg:bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md"
        style={{
          backgroundColor: hexToRgba(activeTheme.surface, 0.94),
          borderColor: 'var(--void-border)',
        }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFullPlayerOpen(true)}
            className="flex-1 flex items-center gap-3 min-w-0 text-start"
          >
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              referrerPolicy="no-referrer"
              className={`w-11 h-11 rounded-xl object-cover shrink-0 ${
                isPlaying && appSettings.playerLayout === 'vinyl' ? 'rounded-full animate-vinyl-spin' : ''
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                {currentTrack.title}
              </p>
              <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                {currentTrack.artist}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <button
              type="button"
              onClick={() => setEqualizerOpen(true)}
              aria-label={t.player.equalizer}
              className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl"
              style={{ color: activeTheme.muted }}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setFullPlayerOpen(true)}
              aria-label={t.player.nowPlaying}
              className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl"
              style={{ color: activeTheme.muted }}
            >
              <Disc3 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              aria-label={isPlaying ? t.common.pause : t.common.play}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
              style={{ color: activeTheme.text }}
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5-Tab Bottom Navigation Bar on Mobile */}
      <nav
        aria-label="Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t backdrop-blur-md"
        style={{
          backgroundColor: hexToRgba(activeTheme.bg, 0.96),
          borderColor: 'var(--void-border)',
        }}
      >
        <div className="grid grid-cols-5 h-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex flex-col items-center justify-center min-h-[44px] transition-colors"
                style={{ color: active ? activeTheme.accent : activeTheme.muted }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen 5-Layout Player Modal */}
      <FullPlayerModal
        open={fullPlayerOpen}
        track={currentTrack}
        queueTracks={queueTracks}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isShuffle={isShuffle}
        repeatMode={repeatMode}
        layout={appSettings.playerLayout}
        visualizerConfig={appSettings.visualizer}
        audioSettings={audioSettings}
        sleepSecondsLeft={sleepSecondsLeft}
        sleepEndOfTrack={sleepEndOfTrack}
        getFrequencyData={getFrequencyData}
        getTimeDomainData={getTimeDomainData}
        onClose={() => setFullPlayerOpen(false)}
        onChangeLayout={(layout: PlayerLayoutId) =>
          setAppSettings((prev) => ({ ...prev, playerLayout: layout }))
        }
        onTogglePlay={() => void handleTogglePlay()}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={(sec) => {
          engineRef.current?.seek(sec);
          setCurrentTime(sec);
        }}
        onVolumeChange={setVolume}
        onToggleShuffle={() => setIsShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'))
        }
        onToggleFavorite={handleToggleFavorite}
        onOpenEqualizer={() => setEqualizerOpen(true)}
        onSaveLyrics={(id, lyr) => void handleSaveLyrics(id, lyr)}
        onPlayQueueIndex={(idx) => {
          const target = queueTracks[idx];
          if (target) void playTrack(target);
        }}
        onRemoveFromQueue={(idx) =>
          setQueueIds((prev) => prev.filter((_, i) => i !== idx))
        }
        onClearQueue={() => setQueueIds([])}
        onSetSleepTimer={(mins, eot) => {
          setSleepEndOfTrack(!!eot);
          setSleepSecondsLeft(mins !== null ? mins * 60 : null);
        }}
        onSpeedChange={(spd) =>
          setAudioSettings((prev) => ({ ...prev, speed: spd }))
        }
      />

      {/* Professional 10-Band Equalizer & DSP Studio Modal */}
      <EqualizerModal
        open={equalizerOpen}
        audioSettings={audioSettings}
        customPresets={customPresets}
        onClose={() => setEqualizerOpen(false)}
        onUpdateAudio={(patch) =>
          setAudioSettings((prev) => ({ ...prev, ...patch }))
        }
        onSelectPreset={(preset) =>
          setAudioSettings((prev) => ({
            ...prev,
            activePresetId: preset.id,
            eqBands: [...preset.bands],
            bassBoost: preset.bassBoost,
            virtualizer: preset.virtualizer,
            reverbMix: preset.reverb,
            saturation: preset.saturation,
          }))
        }
        onSaveCustomPreset={(name) => {
          const newPreset: EqualizerPreset = {
            id: `custom-${Date.now()}`,
            name,
            isCustom: true,
            bands: [...audioSettings.eqBands],
            bassBoost: audioSettings.bassBoost,
            virtualizer: audioSettings.virtualizer,
            reverb: audioSettings.reverbMix,
            saturation: audioSettings.saturation,
          };
          const next = [...customPresets, newPreset];
          setCustomPresets(next);
          saveCustomPresets(next);
          setAudioSettings((prev) => ({ ...prev, activePresetId: newPreset.id }));
        }}
        onDeleteCustomPreset={(id) => {
          const next = customPresets.filter((p) => p.id !== id);
          setCustomPresets(next);
          saveCustomPresets(next);
        }}
      />
    </div>
  );
}
