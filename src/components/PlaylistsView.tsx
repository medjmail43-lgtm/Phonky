import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Download,
  Edit3,
  Heart,
  ListMusic,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import { Playlist, Track } from '../types/void';
import { formatTime } from '../utils/formatters';

interface PlaylistsViewProps {
  tracks: Track[];
  playlists: Playlist[];
  deletedPlaylists: Playlist[];
  activePlaylistId: string | null;
  onSelectPlaylist: (id: string | null) => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRestorePlaylist: (id: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onReorderPlaylistTrack: (playlistId: string, index: number, direction: 'up' | 'down') => void;
  onPlayPlaylist: (tracksList: Track[]) => void;
  onPlayTrack: (track: Track) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  tracks,
  playlists,
  deletedPlaylists,
  activePlaylistId,
  onSelectPlaylist,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRestorePlaylist,
  onRemoveTrackFromPlaylist,
  onReorderPlaylistTrack,
  onPlayPlaylist,
  onPlayTrack,
  onExportBackup,
  onImportBackup,
}) => {
  const { t } = useI18n();
  const { activeTheme } = useTheme();

  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const trackMap = new Map(tracks.map((tr) => [tr.id, tr]));

  const smartPlaylists = [
    {
      id: 'smart-favorites',
      name: t.home.favorites,
      icon: Heart,
      tracks: tracks.filter((tr) => tr.isFavorite),
    },
    {
      id: 'smart-recent',
      name: t.home.recentlyPlayed,
      icon: Clock,
      tracks: [...tracks]
        .filter((tr) => tr.lastPlayedAt > 0)
        .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt),
    },
    {
      id: 'smart-most-played',
      name: t.home.mostPlayed,
      icon: Sparkles,
      tracks: [...tracks]
        .filter((tr) => tr.playCount > 0)
        .sort((a, b) => b.playCount - a.playCount),
    },
  ];

  const activePlaylist = playlists.find((p) => p.id === activePlaylistId) ?? null;
  const activeSmart = smartPlaylists.find((s) => s.id === activePlaylistId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreatePlaylist(newName.trim());
    setNewName('');
  };

  const handleBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  if (activePlaylist || activeSmart) {
    const listTracks: Track[] = activePlaylist
      ? activePlaylist.trackIds.map((id) => trackMap.get(id)).filter((x): x is Track => !!x)
      : activeSmart?.tracks ?? [];

    const title = activePlaylist ? activePlaylist.name : activeSmart!.name;

    return (
      <div className="flex flex-col gap-5 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectPlaylist(null)}
              className="min-h-[40px] px-3.5 rounded-xl text-xs font-medium"
              style={{
                backgroundColor: activeTheme.surface,
                color: activeTheme.text,
                border: '1px solid var(--void-border)',
              }}
            >
              {t.playlists.title}
            </button>
            <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
              {title}
            </h1>
          </div>

          {listTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayPlaylist(listTracks)}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.playlists.playAll}</span>
            </button>
          )}
        </div>

        {listTracks.length === 0 ? (
          <div
            className="rounded-3xl p-8 text-center text-sm"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.muted,
              border: '1px solid var(--void-border)',
            }}
          >
            {t.playlists.emptyPlaylists}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {listTracks.map((tr, idx) => (
              <div
                key={`${tr.id}-${idx}`}
                className="flex items-center gap-3 rounded-2xl p-2.5"
                style={{
                  backgroundColor: activeTheme.surface,
                  border: '1px solid var(--void-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(tr)}
                  className="flex-1 flex items-center gap-3 min-w-0 text-start"
                >
                  <img
                    src={tr.coverUrl}
                    alt={tr.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                      {tr.title}
                    </p>
                    <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                      {tr.artist} · <span className="font-mono">{formatTime(tr.duration)}</span>
                    </p>
                  </div>
                </button>

                {activePlaylist && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorderPlaylistTrack(activePlaylist.id, idx, 'up')}
                      aria-label={t.playlists.moveUp}
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl disabled:opacity-30"
                      style={{ color: activeTheme.muted }}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === listTracks.length - 1}
                      onClick={() => onReorderPlaylistTrack(activePlaylist.id, idx, 'down')}
                      aria-label={t.playlists.moveDown}
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl disabled:opacity-30"
                      style={{ color: activeTheme.muted }}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveTrackFromPlaylist(activePlaylist.id, tr.id)}
                      aria-label={t.playlists.removeSong}
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
          {t.playlists.title}
        </h1>

        <div className="flex items-center gap-2">
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.text,
              border: '1px solid var(--void-border)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.playlists.backupExport}</span>
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.text,
              border: '1px solid var(--void-border)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.playlists.backupImport}</span>
          </button>
        </div>
      </div>

      {/* Create New Playlist Form */}
      <form onSubmit={handleCreate} className="flex items-center gap-2.5">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={t.playlists.namePlaceholder}
          className="flex-1 min-h-[44px] rounded-xl px-4 text-sm focus:outline-none"
          style={{
            backgroundColor: activeTheme.surface,
            color: activeTheme.text,
            border: '1px solid var(--void-border)',
          }}
        />
        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shrink-0"
          style={{ backgroundColor: activeTheme.accent }}
        >
          <Plus className="w-4 h-4" />
          <span>{t.playlists.create}</span>
        </button>
      </form>

      {/* Smart Playlists */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
          {t.playlists.smartPlaylists}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {smartPlaylists.map((sp) => {
            const Icon = sp.icon;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectPlaylist(sp.id)}
                className="rounded-2xl p-4 text-start flex items-center gap-3.5 transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: activeTheme.surface,
                  border: '1px solid var(--void-border)',
                }}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: hexToRgba(activeTheme.accent, 0.16) }}
                >
                  <Icon className="w-5 h-5" style={{ color: activeTheme.accent }} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                    {sp.name}
                  </p>
                  <p className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                    {sp.tracks.length} {t.playlists.tracks}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* User Playlists */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
          {t.playlists.yourPlaylists}
        </h2>
        {playlists.length === 0 ? (
          <p className="text-sm" style={{ color: activeTheme.muted }}>
            {t.playlists.emptyPlaylists}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {playlists.map((pl) => {
              const firstTrack = pl.trackIds.map((id) => trackMap.get(id)).find(Boolean);
              const isRenaming = renamingId === pl.id;

              return (
                <div
                  key={pl.id}
                  className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: activeTheme.surface,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  {isRenaming ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        className="flex-1 min-h-[38px] rounded-xl px-3 text-xs"
                        style={{
                          backgroundColor: activeTheme.surface2,
                          color: activeTheme.text,
                          border: '1px solid var(--void-border)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (renameText.trim()) onRenamePlaylist(pl.id, renameText.trim());
                          setRenamingId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold text-white"
                        style={{ backgroundColor: activeTheme.accent }}
                      >
                        {t.common.save}
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelectPlaylist(pl.id)}
                        className="flex-1 flex items-center gap-3 min-w-0 text-start"
                      >
                        {firstTrack ? (
                          <img
                            src={firstTrack.coverUrl}
                            alt={pl.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: activeTheme.surface2 }}
                          >
                            <ListMusic className="w-5 h-5" style={{ color: activeTheme.accent }} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                            {pl.name}
                          </p>
                          <p className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                            {pl.trackIds.length} {t.playlists.tracks}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(pl.id);
                            setRenameText(pl.name);
                          }}
                          aria-label={t.playlists.rename}
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl"
                          style={{ color: activeTheme.muted }}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(pl.id)}
                          aria-label={t.playlists.delete}
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-xl text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Deleted Playlists Recovery */}
      {deletedPlaylists.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
            {t.playlists.recentlyDeleted}
          </h2>
          <div className="flex flex-col gap-2">
            {deletedPlaylists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-2xl p-3 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: activeTheme.surface,
                  border: '1px solid var(--void-border)',
                }}
              >
                <div>
                  <p className="text-sm font-medium" style={{ color: activeTheme.text }}>
                    {pl.name}
                  </p>
                  <p className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                    {pl.trackIds.length} {t.playlists.tracks}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestorePlaylist(pl.id)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
                  style={{
                    backgroundColor: hexToRgba(activeTheme.accent, 0.16),
                    color: activeTheme.accent,
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.playlists.restore}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
