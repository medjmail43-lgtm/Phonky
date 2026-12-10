import {
  AppSettings,
  AudioSettingsState,
  EqualizerPreset,
  Playlist,
  Track,
} from '../types/void';
import {
  BUILT_IN_STUDIO_TRACKS,
  DEFAULT_APP_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  STUDIO_COVERS,
} from '../data/presetsAndTracks';

const DB_NAME = 'void_music_db_v1';
const DB_VERSION = 1;
const TRACK_STORE = 'local_tracks';

const KEYS = {
  favorites: 'void_favorites_v1',
  playlists: 'void_playlists_v1',
  deletedPlaylists: 'void_deleted_playlists_v1',
  audioSettings: 'void_audio_settings_v1',
  customPresets: 'void_custom_eq_presets_v1',
  appSettings: 'void_app_settings_v1',
  searchHistory: 'void_search_history_v1',
  trackMetaOverrides: 'void_track_meta_v1',
  playStats: 'void_play_stats_v1',
  lastTrackId: 'void_last_track_v1',
};

export interface StoredLocalTrackRecord {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  folder: string;
  duration: number;
  mimeType: string;
  fileSize: number;
  blob: Blob;
  customCoverDataUrl?: string;
  lyrics?: string;
  createdAt: number;
}

interface TrackMetaOverride {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  lyrics?: string;
  coverUrl?: string;
}

interface PlayStat {
  playCount: number;
  lastPlayedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRACK_STORE)) {
        db.createObjectStore(TRACK_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function parseFilenameMetadata(file: File): { title: string; artist: string; album: string; folder: string } {
  const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
  const pathParts = relPath.split('/').filter(Boolean);
  const folder = pathParts.length > 1 ? pathParts[pathParts.length - 2] : 'Device Music';
  const rawName = file.name.replace(/\.[^/.]+$/, '').trim();
  const dashSplit = rawName.split(' - ');
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || 'Unknown Artist',
      title: dashSplit.slice(1).join(' - ').trim() || rawName,
      album: folder,
      folder,
    };
  }
  return {
    title: rawName || 'Unknown Track',
    artist: 'Local Artist',
    album: folder,
    folder,
  };
}

export async function getAllStoredLocalRecords(): Promise<StoredLocalTrackRecord[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readonly');
      const req = tx.objectStore(TRACK_STORE).getAll();
      req.onsuccess = () => resolve((req.result as StoredLocalTrackRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function importLocalAudioFiles(
  files: FileList | File[],
  minDurationSec: number,
  excludedFolders: string[],
  probeDuration: (f: File) => Promise<number>
): Promise<{ imported: Track[]; skippedDuplicates: number; skippedFiltered: number }> {
  const existing = await getAllStoredLocalRecords();
  const existingSig = new Set(existing.map((r) => `${r.title.toLowerCase()}::${r.fileSize}`));
  const excludedLower = excludedFolders.map((f) => f.trim().toLowerCase()).filter(Boolean);

  const db = await openDb();
  const imported: Track[] = [];
  let skippedDuplicates = 0;
  let skippedFiltered = 0;

  const fileArr = Array.from(files);
  for (let i = 0; i < fileArr.length; i++) {
    const file = fileArr[i];
    const isAudioExt = /\.(mp3|flac|wav|aac|ogg|m4a|opus|webm)$/i.test(file.name);
    if (!file.type.startsWith('audio/') && !isAudioExt) {
      continue;
    }

    const meta = parseFilenameMetadata(file);
    if (excludedLower.some((ex) => meta.folder.toLowerCase().includes(ex))) {
      skippedFiltered++;
      continue;
    }

    const sig = `${meta.title.toLowerCase()}::${file.size}`;
    if (existingSig.has(sig)) {
      skippedDuplicates++;
      continue;
    }

    const dur = await probeDuration(file);
    if (dur < minDurationSec) {
      skippedFiltered++;
      continue;
    }

    existingSig.add(sig);
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record: StoredLocalTrackRecord = {
      id,
      title: meta.title,
      artist: meta.artist,
      album: meta.album,
      genre: 'Local Audio',
      folder: meta.folder,
      duration: Math.max(1, Math.round(dur)),
      mimeType: file.type || 'audio/mpeg',
      fileSize: file.size,
      blob: file,
      createdAt: Date.now(),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readwrite');
      tx.objectStore(TRACK_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    imported.push({
      id: record.id,
      title: record.title,
      artist: record.artist,
      album: record.album,
      genre: record.genre,
      folder: record.folder,
      bpm: 0,
      duration: record.duration,
      coverUrl: STUDIO_COVERS[(existing.length + imported.length) % STUDIO_COVERS.length],
      isLocal: true,
      isFavorite: false,
      playCount: 0,
      lastPlayedAt: 0,
      addedAt: record.createdAt,
      mimeType: record.mimeType,
      fileSize: record.fileSize,
    });
  }

  return { imported, skippedDuplicates, skippedFiltered };
}

export async function loadLocalTracks(): Promise<Track[]> {
  const rows = await getAllStoredLocalRecords();
  return rows
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((row, idx) => ({
      id: row.id,
      title: row.title,
      artist: row.artist,
      album: row.album,
      genre: row.genre,
      folder: row.folder,
      bpm: 0,
      duration: row.duration,
      coverUrl: row.customCoverDataUrl || STUDIO_COVERS[idx % STUDIO_COVERS.length],
      isLocal: true,
      isFavorite: false,
      playCount: 0,
      lastPlayedAt: 0,
      addedAt: row.createdAt,
      lyrics: row.lyrics,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
    }));
}

export async function getLocalTrackBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const row = await new Promise<StoredLocalTrackRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readonly');
      const req = tx.objectStore(TRACK_STORE).get(id);
      req.onsuccess = () => resolve(req.result as StoredLocalTrackRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    return row?.blob ?? null;
  } catch {
    return null;
  }
}

export async function deleteLocalTrack(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TRACK_STORE, 'readwrite');
    tx.objectStore(TRACK_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateLocalTrackRecord(
  id: string,
  patch: Partial<Pick<StoredLocalTrackRecord, 'title' | 'artist' | 'album' | 'genre' | 'lyrics' | 'customCoverDataUrl'>>
): Promise<void> {
  try {
    const db = await openDb();
    const existing = await new Promise<StoredLocalTrackRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readonly');
      const req = tx.objectStore(TRACK_STORE).get(id);
      req.onsuccess = () => resolve(req.result as StoredLocalTrackRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!existing) return;
    const updated: StoredLocalTrackRecord = { ...existing, ...patch };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readwrite');
      tx.objectStore(TRACK_STORE).put(updated);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IDB update errors
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export const loadFavorites = (): string[] =>
  readJson<string[]>(
    KEYS.favorites,
    BUILT_IN_STUDIO_TRACKS.filter((t) => t.isFavorite).map((t) => t.id)
  );
export const saveFavorites = (ids: string[]) => writeJson(KEYS.favorites, ids);

export const loadPlaylists = (): Playlist[] =>
  readJson<Playlist[]>(KEYS.playlists, [
    {
      id: 'pl-midnight-drift',
      name: 'Midnight Drift Session',
      trackIds: ['void-drift-silvia', 'void-brazilian-rotor', 'void-nightrun-tunnel'],
      createdAt: Date.now() - 86400000,
      updatedAt: Date.now() - 86400000,
    },
  ]);
export const savePlaylists = (list: Playlist[]) => writeJson(KEYS.playlists, list);

export const loadDeletedPlaylists = (): Playlist[] =>
  readJson<Playlist[]>(KEYS.deletedPlaylists, []);
export const saveDeletedPlaylists = (list: Playlist[]) => writeJson(KEYS.deletedPlaylists, list);

export const loadAudioSettings = (): AudioSettingsState => {
  const saved = readJson<Partial<AudioSettingsState>>(KEYS.audioSettings, {});
  return {
    ...DEFAULT_AUDIO_SETTINGS,
    ...saved,
    eqBands:
      Array.isArray(saved.eqBands) && saved.eqBands.length === 10
        ? saved.eqBands
        : [...DEFAULT_AUDIO_SETTINGS.eqBands],
  };
};
export const saveAudioSettings = (s: AudioSettingsState) => writeJson(KEYS.audioSettings, s);

export const loadCustomPresets = (): EqualizerPreset[] =>
  readJson<EqualizerPreset[]>(KEYS.customPresets, []);
export const saveCustomPresets = (p: EqualizerPreset[]) => writeJson(KEYS.customPresets, p);

export const loadAppSettings = (): AppSettings => {
  const saved = readJson<Partial<AppSettings>>(KEYS.appSettings, {});
  return {
    ...DEFAULT_APP_SETTINGS,
    ...saved,
    visualizer: {
      ...DEFAULT_APP_SETTINGS.visualizer,
      ...(saved.visualizer || {}),
    },
    excludedFolders: Array.isArray(saved.excludedFolders)
      ? saved.excludedFolders
      : DEFAULT_APP_SETTINGS.excludedFolders,
  };
};
export const saveAppSettings = (s: AppSettings) => writeJson(KEYS.appSettings, s);

export const loadSearchHistory = (): string[] => readJson<string[]>(KEYS.searchHistory, []);
export const saveSearchHistory = (h: string[]) => writeJson(KEYS.searchHistory, h);

export const loadTrackMetaOverrides = (): Record<string, TrackMetaOverride> =>
  readJson<Record<string, TrackMetaOverride>>(KEYS.trackMetaOverrides, {});
export const saveTrackMetaOverrides = (m: Record<string, TrackMetaOverride>) =>
  writeJson(KEYS.trackMetaOverrides, m);

export const loadPlayStats = (): Record<string, PlayStat> =>
  readJson<Record<string, PlayStat>>(KEYS.playStats, {});
export const savePlayStats = (s: Record<string, PlayStat>) => writeJson(KEYS.playStats, s);

export const loadLastTrackId = (): string => readJson<string>(KEYS.lastTrackId, BUILT_IN_STUDIO_TRACKS[0].id);
export const saveLastTrackId = (id: string) => writeJson(KEYS.lastTrackId, id);

export function exportFullBackupJson(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      playlists: loadPlaylists(),
      favorites: loadFavorites(),
      audioSettings: loadAudioSettings(),
      customPresets: loadCustomPresets(),
      appSettings: loadAppSettings(),
    },
    null,
    2
  );
}

export function importFullBackupJson(jsonText: string): boolean {
  try {
    const parsed = JSON.parse(jsonText);
    if (Array.isArray(parsed.playlists)) savePlaylists(parsed.playlists);
    if (Array.isArray(parsed.favorites)) saveFavorites(parsed.favorites);
    if (parsed.audioSettings) saveAudioSettings(parsed.audioSettings);
    if (Array.isArray(parsed.customPresets)) saveCustomPresets(parsed.customPresets);
    if (parsed.appSettings) saveAppSettings(parsed.appSettings);
    return true;
  } catch {
    return false;
  }
}
