import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  FolderOpen,
  FolderSearch,
  Heart,
  Info,
  ListPlus,
  MoreVertical,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import { LibrarySortBy, LibrarySubTab, Playlist, Track } from '../types/void';
import { formatTime } from '../utils/formatters';

interface LibraryViewProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrackId: string;
  isPlaying: boolean;
  isScanning: boolean;
  scanStatusText: string | null;
  subTab: LibrarySubTab;
  activeGroupFilter: string | null;
  sortBy: LibrarySortBy;
  sortAsc: boolean;
  onChangeSubTab: (tab: LibrarySubTab, groupFilter?: string | null) => void;
  onChangeSort: (sortBy: LibrarySortBy) => void;
  onPlayTrack: (track: Track) => void;
  onToggleFavorite: (id: string) => void;
  onAddToQueue: (ids: string[]) => void;
  onAddToPlaylist: (playlistId: string, trackIds: string[]) => void;
  onDeleteLocalTrack: (id: string) => void;
  onUpdateTrackMeta: (
    id: string,
    patch: { title: string; artist: string; album: string; genre: string; coverUrl?: string }
  ) => void;
  onScanFolder: () => void;
  onImportFiles: () => void;
  onRescan: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  playlists,
  currentTrackId,
  isPlaying,
  isScanning,
  scanStatusText,
  subTab,
  activeGroupFilter,
  sortBy,
  sortAsc,
  onChangeSubTab,
  onChangeSort,
  onPlayTrack,
  onToggleFavorite,
  onAddToQueue,
  onAddToPlaylist,
  onDeleteLocalTrack,
  onUpdateTrackMeta,
  onScanFolder,
  onImportFiles,
  onRescan,
}) => {
  const { t } = useI18n();
  const { activeTheme } = useTheme();

  const [filterText, setFilterText] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [menuTrackId, setMenuTrackId] = useState<string | null>(null);
  const [infoTrack, setInfoTrack] = useState<Track | null>(null);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [editForm, setEditForm] = useState({ title: '', artist: '', album: '', genre: '', coverUrl: '' });
  const [playlistPickerIds, setPlaylistPickerIds] = useState<string[] | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const subTabs: { id: LibrarySubTab; label: string }[] = [
    { id: 'songs', label: t.library.tabs.songs },
    { id: 'albums', label: t.library.tabs.albums },
    { id: 'artists', label: t.library.tabs.artists },
    { id: 'genres', label: t.library.tabs.genres },
    { id: 'folders', label: t.library.tabs.folders },
    { id: 'favorites', label: t.library.tabs.favorites },
    { id: 'recent', label: t.library.tabs.recent },
    { id: 'most_played', label: t.library.tabs.most_played },
  ];

  // Grouped collections when viewing Albums / Artists / Genres / Folders without a selected group
  const groups = useMemo(() => {
    if (!['albums', 'artists', 'genres', 'folders'].includes(subTab)) return [];
    const map = new Map<string, { name: string; count: number; cover: string }>();
    tracks.forEach((tr) => {
      const key =
        subTab === 'albums'
          ? tr.album
          : subTab === 'artists'
            ? tr.artist
            : subTab === 'genres'
              ? tr.genre
              : tr.folder;
      if (!map.has(key)) {
        map.set(key, { name: key, count: 0, cover: tr.coverUrl });
      }
      map.get(key)!.count++;
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [tracks, subTab]);

  const displayedTracks = useMemo(() => {
    let list = [...tracks];

    if (subTab === 'favorites') {
      list = list.filter((tr) => tr.isFavorite);
    } else if (subTab === 'recent') {
      list = list
        .filter((tr) => tr.lastPlayedAt > 0)
        .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
    } else if (subTab === 'most_played') {
      list = list
        .filter((tr) => tr.playCount > 0)
        .sort((a, b) => b.playCount - a.playCount);
    } else if (activeGroupFilter) {
      if (subTab === 'albums') list = list.filter((tr) => tr.album === activeGroupFilter);
      if (subTab === 'artists') list = list.filter((tr) => tr.artist === activeGroupFilter);
      if (subTab === 'genres') list = list.filter((tr) => tr.genre === activeGroupFilter);
      if (subTab === 'folders') list = list.filter((tr) => tr.folder === activeGroupFilter);
    }

    const q = filterText.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (tr) =>
          tr.title.toLowerCase().includes(q) ||
          tr.artist.toLowerCase().includes(q) ||
          tr.album.toLowerCase().includes(q) ||
          tr.genre.toLowerCase().includes(q) ||
          tr.folder.toLowerCase().includes(q)
      );
    }

    if (subTab !== 'recent' && subTab !== 'most_played') {
      list.sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'title') cmp = a.title.localeCompare(b.title);
        else if (sortBy === 'artist') cmp = a.artist.localeCompare(b.artist);
        else if (sortBy === 'addedAt') cmp = a.addedAt - b.addedAt;
        else if (sortBy === 'playCount') cmp = a.playCount - b.playCount;
        else if (sortBy === 'duration') cmp = a.duration - b.duration;
        return sortAsc ? cmp : -cmp;
      });
    }

    return list;
  }, [tracks, subTab, activeGroupFilter, filterText, sortBy, sortAsc]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openEditModal = (tr: Track) => {
    setEditingTrack(tr);
    setEditForm({
      title: tr.title,
      artist: tr.artist,
      album: tr.album,
      genre: tr.genre,
      coverUrl: tr.coverUrl,
    });
    setMenuTrackId(null);
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditForm((prev) => ({ ...prev, coverUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const showGroupGrid =
    ['albums', 'artists', 'genres', 'folders'].includes(subTab) && !activeGroupFilter;

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Header & Scanner Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
            {t.library.title}
          </h1>
          <p className="text-xs font-mono mt-0.5" style={{ color: activeTheme.muted }}>
            {tracks.length} {t.library.foundTracks}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRescan}
            disabled={isScanning}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.text,
              border: '1px solid var(--void-border)',
            }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>{t.library.rescan}</span>
          </button>

          <button
            type="button"
            onClick={onScanFolder}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.text,
              border: '1px solid var(--void-border)',
            }}
          >
            <FolderSearch className="w-3.5 h-3.5" style={{ color: activeTheme.accent }} />
            <span>{t.library.scanFolder}</span>
          </button>

          <button
            type="button"
            onClick={onImportFiles}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: activeTheme.accent }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.library.addAudioFiles}</span>
          </button>
        </div>
      </div>

      {/* Scan Progress Banner */}
      {(isScanning || scanStatusText) && (
        <div
          className="rounded-xl px-4 py-2.5 text-xs flex items-center justify-between"
          style={{
            backgroundColor: hexToRgba(activeTheme.accent, 0.12),
            border: `1px solid ${hexToRgba(activeTheme.accent, 0.35)}`,
            color: activeTheme.text,
          }}
        >
          <span>{isScanning ? t.library.scanning : scanStatusText}</span>
        </div>
      )}

      {/* Sub-Tabs Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id, null)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: active ? activeTheme.accent : activeTheme.surface,
                color: active ? '#FFFFFF' : activeTheme.muted,
                border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter / Sort / Multi-select Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            style={{ color: activeTheme.muted }}
          />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full min-h-[42px] rounded-xl ps-10 pe-3 text-sm focus:outline-none"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.text,
              border: '1px solid var(--void-border)',
            }}
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => onChangeSort(e.target.value as LibrarySortBy)}
          aria-label={t.library.sortBy}
          className="min-h-[42px] rounded-xl px-3 text-xs font-medium focus:outline-none"
          style={{
            backgroundColor: activeTheme.surface,
            color: activeTheme.text,
            border: '1px solid var(--void-border)',
          }}
        >
          <option value="addedAt">{t.library.sortAdded}</option>
          <option value="title">{t.library.sortTitle}</option>
          <option value="artist">{t.library.sortArtist}</option>
          <option value="playCount">{t.library.sortPlays}</option>
          <option value="duration">{t.library.sortDuration}</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setSelectMode((v) => !v);
            setSelectedIds([]);
          }}
          className="min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5"
          style={{
            backgroundColor: selectMode ? activeTheme.accent : activeTheme.surface,
            color: selectMode ? '#FFFFFF' : activeTheme.text,
            border: '1px solid var(--void-border)',
          }}
        >
          <CheckSquare className="w-4 h-4" />
          <span>{selectMode ? t.library.cancelSelect : t.library.selectMode}</span>
        </button>
      </div>

      {/* Multi-Select Batch Action Bar */}
      {selectMode && selectedIds.length > 0 && (
        <div
          className="rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: hexToRgba(activeTheme.accent, 0.14),
            border: `1px solid ${hexToRgba(activeTheme.accent, 0.35)}`,
          }}
        >
          <span className="text-xs font-semibold font-mono" style={{ color: activeTheme.text }}>
            {selectedIds.length} {t.library.selectedCount}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onAddToQueue(selectedIds);
                setSelectMode(false);
                setSelectedIds([]);
              }}
              className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              {t.library.addToQueue}
            </button>
            <button
              type="button"
              onClick={() => setPlaylistPickerIds(selectedIds)}
              className="min-h-[38px] px-3 rounded-xl text-xs font-medium"
              style={{
                backgroundColor: activeTheme.surface,
                color: activeTheme.text,
                border: '1px solid var(--void-border)',
              }}
            >
              {t.library.addToPlaylist}
            </button>
            <button
              type="button"
              onClick={() => {
                selectedIds.forEach((id) => onToggleFavorite(id));
                setSelectMode(false);
                setSelectedIds([]);
              }}
              className="min-h-[38px] px-3 rounded-xl text-xs font-medium"
              style={{
                backgroundColor: activeTheme.surface,
                color: activeTheme.text,
                border: '1px solid var(--void-border)',
              }}
            >
              {t.library.toggleFav}
            </button>
          </div>
        </div>
      )}

      {/* Active Group Breadcrumb */}
      {activeGroupFilter && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeSubTab(subTab, null)}
            className="text-xs font-medium underline underline-offset-4"
            style={{ color: activeTheme.accent }}
          >
            {t.library.tabs[subTab]}
          </button>
          <span style={{ color: activeTheme.muted }}>/</span>
          <span className="text-sm font-semibold" style={{ color: activeTheme.text }}>
            {activeGroupFilter}
          </span>
        </div>
      )}

      {/* Group Grid (Albums, Artists, Genres, Folders) */}
      {showGroupGrid ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {groups.map((grp) => (
            <button
              key={grp.name}
              type="button"
              onClick={() => onChangeSubTab(subTab, grp.name)}
              className="rounded-2xl p-3 text-start transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              {subTab === 'folders' ? (
                <div
                  className="w-full aspect-square rounded-xl flex items-center justify-center mb-2.5"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <FolderOpen className="w-10 h-10" style={{ color: activeTheme.accent }} />
                </div>
              ) : (
                <img
                  src={grp.cover}
                  alt={grp.name}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-square rounded-xl object-cover mb-2.5"
                />
              )}
              <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                {grp.name}
              </p>
              <p className="text-xs font-mono mt-0.5" style={{ color: activeTheme.muted }}>
                {grp.count} {t.home.songsCount}
              </p>
            </button>
          ))}
        </div>
      ) : displayedTracks.length === 0 ? (
        <div
          className="rounded-3xl p-8 text-center flex flex-col items-center gap-3"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <Music className="w-10 h-10" style={{ color: activeTheme.muted }} />
          <p className="text-base font-semibold" style={{ color: activeTheme.text }}>
            {t.library.emptyTitle}
          </p>
          <p className="text-xs max-w-sm" style={{ color: activeTheme.muted }}>
            {t.library.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {displayedTracks.map((tr) => {
            const isActive = tr.id === currentTrackId;
            const isSelected = selectedIds.includes(tr.id);
            const menuOpen = menuTrackId === tr.id;

            return (
              <div
                key={tr.id}
                className="relative flex items-center gap-3 rounded-2xl p-2.5 transition-colors"
                style={{
                  backgroundColor: isActive
                    ? hexToRgba(activeTheme.accent, 0.14)
                    : activeTheme.surface,
                  border: `1px solid ${isActive ? activeTheme.accent : 'var(--void-border)'}`,
                }}
              >
                {selectMode && (
                  <button
                    type="button"
                    onClick={() => toggleSelect(tr.id)}
                    className="min-h-[44px] min-w-[40px] flex items-center justify-center shrink-0"
                    style={{ color: isSelected ? activeTheme.accent : activeTheme.muted }}
                  >
                    {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => (selectMode ? toggleSelect(tr.id) : onPlayTrack(tr))}
                  className="flex-1 flex items-center gap-3 min-w-0 text-start"
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0">
                    <img
                      src={tr.coverUrl}
                      alt={tr.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {isActive && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                        {isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-semibold truncate"
                      style={{ color: isActive ? activeTheme.accent : activeTheme.text }}
                    >
                      {tr.title}
                    </p>
                    <p className="text-xs truncate mt-0.5" style={{ color: activeTheme.muted }}>
                      {tr.artist}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{tr.isLocal ? t.library.localBadge : t.library.studioBadge}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono">{formatTime(tr.duration)}</span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(tr.id)}
                  aria-label={t.library.toggleFav}
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 ${tr.isFavorite ? 'fill-current' : ''}`}
                    style={{ color: tr.isFavorite ? activeTheme.accent2 : activeTheme.muted }}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setMenuTrackId(menuOpen ? null : tr.id)}
                  aria-label="Track options"
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl shrink-0"
                  style={{ color: activeTheme.muted }}
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {/* Row Context Menu */}
                {menuOpen && (
                  <div
                    className="absolute end-3 top-14 z-30 w-52 rounded-2xl p-1.5 shadow-2xl flex flex-col gap-0.5"
                    style={{
                      backgroundColor: activeTheme.surface2,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onAddToQueue([tr.id]);
                        setMenuTrackId(null);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-start hover:bg-white/5"
                      style={{ color: activeTheme.text }}
                    >
                      <ListPlus className="w-4 h-4" />
                      <span>{t.library.addToQueue}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistPickerIds([tr.id]);
                        setMenuTrackId(null);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-start hover:bg-white/5"
                      style={{ color: activeTheme.text }}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.library.addToPlaylist}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(tr)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-start hover:bg-white/5"
                      style={{ color: activeTheme.text }}
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>{t.library.editMetadata}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInfoTrack(tr);
                        setMenuTrackId(null);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-start hover:bg-white/5"
                      style={{ color: activeTheme.text }}
                    >
                      <Info className="w-4 h-4" />
                      <span>{t.library.songInfo}</span>
                    </button>
                    {tr.isLocal && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteLocalTrack(tr.id);
                          setMenuTrackId(null);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-start hover:bg-white/5 text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{t.library.deleteFromLibrary}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Playlist Picker Modal */}
      {playlistPickerIds && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-sm rounded-3xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <h3 className="font-display text-lg font-bold" style={{ color: activeTheme.text }}>
              {t.library.addToPlaylist}
            </h3>
            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    onAddToPlaylist(pl.id, playlistPickerIds);
                    setPlaylistPickerIds(null);
                    setSelectMode(false);
                    setSelectedIds([]);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-start text-sm font-medium flex items-center justify-between"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                  }}
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                    {pl.trackIds.length}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPlaylistPickerIds(null)}
              className="min-h-[42px] rounded-xl text-xs font-medium"
              style={{ backgroundColor: activeTheme.surface2, color: activeTheme.muted }}
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}

      {/* Song Info Modal */}
      {infoTrack && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-3xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <h3 className="font-display text-lg font-bold" style={{ color: activeTheme.text }}>
              {t.library.songInfo}
            </h3>
            <div className="space-y-2 text-xs" style={{ color: activeTheme.muted }}>
              <p><strong style={{ color: activeTheme.text }}>{t.library.sortTitle}:</strong> {infoTrack.title}</p>
              <p><strong style={{ color: activeTheme.text }}>{t.library.sortArtist}:</strong> {infoTrack.artist}</p>
              <p><strong style={{ color: activeTheme.text }}>{t.home.albums}:</strong> {infoTrack.album}</p>
              <p><strong style={{ color: activeTheme.text }}>{t.library.tabs.genres}:</strong> {infoTrack.genre}</p>
              <p><strong style={{ color: activeTheme.text }}>{t.library.tabs.folders}:</strong> {infoTrack.folder}</p>
              <p className="font-mono"><strong style={{ color: activeTheme.text }}>{t.library.sortDuration}:</strong> {formatTime(infoTrack.duration)}</p>
              <p className="font-mono"><strong style={{ color: activeTheme.text }}>{t.home.playsCount}:</strong> {infoTrack.playCount}</p>
              {infoTrack.mimeType && (
                <p className="font-mono"><strong style={{ color: activeTheme.text }}>MIME:</strong> {infoTrack.mimeType}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setInfoTrack(null)}
              className="mt-2 min-h-[42px] rounded-xl text-xs font-semibold text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}

      {/* Metadata & Custom Artwork Editor Modal */}
      {editingTrack && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-3xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <h3 className="font-display text-lg font-bold" style={{ color: activeTheme.text }}>
              {t.library.editMetadata}
            </h3>

            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverFileChange}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              <img
                src={editForm.coverUrl}
                alt={editForm.title}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium"
                style={{
                  backgroundColor: activeTheme.surface2,
                  color: activeTheme.text,
                  border: '1px solid var(--void-border)',
                }}
              >
                {t.library.customCover}
              </button>
            </div>

            {(['title', 'artist', 'album', 'genre'] as const).map((field) => (
              <input
                key={field}
                type="text"
                value={editForm[field]}
                onChange={(e) => setEditForm((prev) => ({ ...prev, [field]: e.target.value }))}
                className="w-full min-h-[42px] rounded-xl px-3 text-sm"
                style={{
                  backgroundColor: activeTheme.surface2,
                  color: activeTheme.text,
                  border: '1px solid var(--void-border)',
                }}
              />
            ))}

            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => setEditingTrack(null)}
                className="flex-1 min-h-[42px] rounded-xl text-xs font-medium"
                style={{ backgroundColor: activeTheme.surface2, color: activeTheme.muted }}
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateTrackMeta(editingTrack.id, editForm);
                  setEditingTrack(null);
                }}
                className="flex-1 min-h-[42px] rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: activeTheme.accent }}
              >
                {t.library.saveMeta}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
