import React, { useMemo, useState } from 'react';
import { Clock, Disc, FolderOpen, ListMusic, Play, Search, Trash2, User } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { LibrarySubTab, Playlist, Track } from '../types/void';
import { formatTime } from '../utils/formatters';

interface SearchViewProps {
  tracks: Track[];
  playlists: Playlist[];
  searchHistory: string[];
  onSaveSearchTerm: (term: string) => void;
  onClearSearchHistory: () => void;
  onPlayTrack: (track: Track) => void;
  onOpenPlaylist: (id: string) => void;
  onOpenLibraryGroup: (tab: LibrarySubTab, group: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  tracks,
  playlists,
  searchHistory,
  onSaveSearchTerm,
  onClearSearchHistory,
  onPlayTrack,
  onOpenPlaylist,
  onOpenLibraryGroup,
}) => {
  const { t } = useI18n();
  const { activeTheme } = useTheme();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return null;
    const songs = tracks.filter(
      (tr) =>
        tr.title.toLowerCase().includes(q) ||
        tr.artist.toLowerCase().includes(q) ||
        tr.album.toLowerCase().includes(q)
    );
    const artists = Array.from(
      new Set(tracks.map((tr) => tr.artist).filter((a) => a.toLowerCase().includes(q)))
    );
    const albums = Array.from(
      new Set(tracks.map((tr) => tr.album).filter((a) => a.toLowerCase().includes(q)))
    );
    const genres = Array.from(
      new Set(tracks.map((tr) => tr.genre).filter((g) => g.toLowerCase().includes(q)))
    );
    const folders = Array.from(
      new Set(tracks.map((tr) => tr.folder).filter((f) => f.toLowerCase().includes(q)))
    );
    const matchedPlaylists = playlists.filter((p) => p.name.toLowerCase().includes(q));

    return { songs, artists, albums, genres, folders, playlists: matchedPlaylists };
  }, [q, tracks, playlists]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSaveSearchTerm(query.trim());
    }
  };

  const hasAnyResult =
    results &&
    (results.songs.length > 0 ||
      results.artists.length > 0 ||
      results.albums.length > 0 ||
      results.genres.length > 0 ||
      results.folders.length > 0 ||
      results.playlists.length > 0);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
        {t.search.title}
      </h1>

      <form onSubmit={handleSubmit} className="relative">
        <Search
          className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none"
          style={{ color: activeTheme.muted }}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search.placeholder}
          className="w-full min-h-[48px] rounded-2xl ps-11 pe-4 text-sm focus:outline-none"
          style={{
            backgroundColor: activeTheme.surface,
            color: activeTheme.text,
            border: '1px solid var(--void-border)',
          }}
        />
      </form>

      {!q && searchHistory.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
              {t.search.recentSearches}
            </h2>
            <button
              type="button"
              onClick={onClearSearchHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 min-h-[36px] px-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.search.clearHistory}</span>
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {searchHistory.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-start text-sm"
                style={{
                  backgroundColor: activeTheme.surface,
                  color: activeTheme.text,
                  border: '1px solid var(--void-border)',
                }}
              >
                <Clock className="w-4 h-4 shrink-0" style={{ color: activeTheme.muted }} />
                <span className="truncate">{term}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {q && results && !hasAnyResult && (
        <p className="text-sm text-center py-10" style={{ color: activeTheme.muted }}>
          {t.search.noResults}
        </p>
      )}

      {results && hasAnyResult && (
        <div className="flex flex-col gap-6">
          {results.songs.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
                {t.search.songs}
              </h2>
              {results.songs.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    onSaveSearchTerm(query.trim());
                    onPlayTrack(tr);
                  }}
                  className="flex items-center justify-between gap-3 rounded-2xl p-2.5 text-start"
                  style={{
                    backgroundColor: activeTheme.surface,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={tr.coverUrl}
                      alt={tr.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                        {tr.title}
                      </p>
                      <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                        {tr.artist} · {tr.album}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                      {formatTime(tr.duration)}
                    </span>
                    <Play className="w-4 h-4" style={{ color: activeTheme.accent }} />
                  </div>
                </button>
              ))}
            </section>
          )}

          {results.artists.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
                {t.search.artists}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.artists.map((artist) => (
                  <button
                    key={artist}
                    type="button"
                    onClick={() => onOpenLibraryGroup('artists', artist)}
                    className="flex items-center gap-3 rounded-xl p-3 text-start"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <User className="w-4 h-4" style={{ color: activeTheme.accent }} />
                    <span className="text-sm font-medium truncate" style={{ color: activeTheme.text }}>
                      {artist}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.albums.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
                {t.search.albums}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.albums.map((album) => (
                  <button
                    key={album}
                    type="button"
                    onClick={() => onOpenLibraryGroup('albums', album)}
                    className="flex items-center gap-3 rounded-xl p-3 text-start"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <Disc className="w-4 h-4" style={{ color: activeTheme.accent }} />
                    <span className="text-sm font-medium truncate" style={{ color: activeTheme.text }}>
                      {album}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.playlists.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
                {t.search.playlists}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onOpenPlaylist(pl.id)}
                    className="flex items-center gap-3 rounded-xl p-3 text-start"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <ListMusic className="w-4 h-4" style={{ color: activeTheme.accent }} />
                    <span className="text-sm font-medium truncate" style={{ color: activeTheme.text }}>
                      {pl.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(results.genres.length > 0 || results.folders.length > 0) && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.muted }}>
                {t.search.genres} · {t.search.folders}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.genres.map((g) => (
                  <button
                    key={`g-${g}`}
                    type="button"
                    onClick={() => onOpenLibraryGroup('genres', g)}
                    className="flex items-center gap-3 rounded-xl p-3 text-start"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <span className="text-sm font-medium truncate" style={{ color: activeTheme.text }}>
                      {g}
                    </span>
                  </button>
                ))}
                {results.folders.map((f) => (
                  <button
                    key={`f-${f}`}
                    type="button"
                    onClick={() => onOpenLibraryGroup('folders', f)}
                    className="flex items-center gap-3 rounded-xl p-3 text-start"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <FolderOpen className="w-4 h-4" style={{ color: activeTheme.accent }} />
                    <span className="text-sm font-medium truncate" style={{ color: activeTheme.text }}>
                      {f}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
