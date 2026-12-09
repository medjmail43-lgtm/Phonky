import React, { useMemo, useRef, useState } from 'react';
import { Disc3, FolderPlus, Heart, Play, Search, Trash2 } from 'lucide-react';
import { Track } from '../types/music';
import { formatTime } from './PlayerView';

interface LibraryViewProps {
  tracks: Track[];
  currentTrackId: string;
  isPlaying: boolean;
  onSelectTrack: (track: Track) => void;
  onToggleFavorite: (id: string) => void;
  onImportFiles: (files: FileList) => Promise<void>;
  onDeleteLocalTrack: (id: string) => Promise<void>;
}

type LibraryFilter = 'all' | 'favorites' | 'local' | 'builtin';

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  currentTrackId,
  isPlaying,
  onSelectTrack,
  onToggleFavorite,
  onImportFiles,
  onDeleteLocalTrack,
}) => {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [query, setQuery] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if (filter === 'favorites' && !t.isFavorite) return false;
      if (filter === 'local' && !t.isLocal) return false;
      if (filter === 'builtin' && t.isLocal) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.style.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tracks, filter, query]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsImporting(true);
    try {
      await onImportFiles(files);
      setFilter('all');
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const filterButtons: { id: LibraryFilter; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'builtin', label: 'فونك مدمج' },
    { id: 'local', label: 'من الهاتف' },
    { id: 'favorites', label: 'المفضلة' },
  ];

  return (
    <section className="rounded-3xl bg-[#141418] border border-white/[0.08] p-4 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">مكتبة الفونك والصوتيات</h2>
          <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
            {tracks.length} مقطع محفوظ محلياً وجاهز للتشغيل بدون إنترنت
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isImporting}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
        >
          <FolderPlus className="w-4 h-4 shrink-0" />
          <span>{isImporting ? 'جارٍ الاستيراد...' : 'استيراد من الهاتف'}</span>
        </button>
      </div>

      {/* Search & Segmented Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم المقطع أو الأسلوب..."
            className="w-full min-h-[44px] rounded-xl bg-[#1C1C22] border border-white/[0.08] pr-10 pl-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1C1C22] border border-white/[0.06] overflow-x-auto">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === btn.id
                  ? 'bg-rose-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Track List */}
      {filteredTracks.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-2xl bg-[#1C1C22]/50 border border-white/[0.05]">
          <Disc3 className="w-10 h-10 text-zinc-600 mx-auto" />
          <p className="mt-3 text-sm font-medium text-zinc-300">لا توجد مقاطع مطابقة حالياً</p>
          <p className="mt-1 text-xs text-zinc-500">
            {filter === 'local'
              ? 'اضغط «استيراد من الهاتف» لإضافة ملفات MP3 أو WAV وحفظها أوفلاين.'
              : 'جرّب تغيير البحث أو الفلتر.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {filteredTracks.map((item) => {
            const isCurrent = item.id === currentTrackId;
            return (
              <li
                key={item.id}
                className={`flex items-center gap-3 py-2.5 px-2 rounded-xl transition-colors ${
                  isCurrent ? 'bg-white/[0.05]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTrack(item)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-right min-h-[48px]"
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#1C1C22] shrink-0 border border-white/[0.08]">
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {isCurrent && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        {isPlaying ? (
                          <div className="flex items-end gap-0.5 h-4">
                            <span className="w-1 bg-rose-500 h-2.5 animate-pulse" />
                            <span className="w-1 bg-rose-500 h-4" />
                            <span className="w-1 bg-rose-500 h-3 animate-pulse" />
                          </div>
                        ) : (
                          <Play className="w-4 h-4 text-rose-500 fill-current" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold truncate ${
                        isCurrent ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      <span>{item.artist}</span>
                      <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                      <span>{item.style}</span>
                      {item.bpm > 0 && (
                        <>
                          <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.bpm} BPM</span>
                        </>
                      )}
                      <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTime(item.duration)}</span>
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        item.isFavorite ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                  </button>

                  {item.isLocal && (
                    <button
                      type="button"
                      onClick={() => void onDeleteLocalTrack(item.id)}
                      aria-label={`حذف ${item.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
