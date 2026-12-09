import { AudioFxState, Track } from '../types/music';
import { DEFAULT_FX_STATE } from '../data/builtInTracks';

const DB_NAME = 'phonkflow_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'local_tracks';

const FAVORITES_KEY = 'phonkflow_favorites_v1';
const FX_KEY = 'phonkflow_fx_v1';

interface StoredLocalTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
  mimeType: string;
  blob: Blob;
  createdAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalTrack(
  file: File,
  duration: number,
  fallbackCover: string
): Promise<Track> {
  const db = await openDb();
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '').trim() || 'Local Phonk Track';

  const record: StoredLocalTrack = {
    id,
    title: cleanTitle,
    artist: 'ملف محلي · الهاتف',
    duration: Math.max(1, Math.round(duration)),
    mimeType: file.type || 'audio/mpeg',
    blob: file,
    createdAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    id,
    title: record.title,
    artist: record.artist,
    style: 'Local Audio',
    bpm: 0,
    duration: record.duration,
    coverUrl: fallbackCover,
    isLocal: true,
    isFavorite: false,
    mimeType: record.mimeType,
  };
}

export async function loadLocalTracks(fallbackCovers: string[]): Promise<Track[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<StoredLocalTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredLocalTrack[]) || []);
      req.onerror = () => reject(req.error);
    });

    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((row, idx) => ({
        id: row.id,
        title: row.title,
        artist: row.artist,
        style: 'Local Audio',
        bpm: 0,
        duration: row.duration,
        coverUrl: fallbackCovers[idx % fallbackCovers.length],
        isLocal: true,
        isFavorite: false,
        mimeType: row.mimeType,
      }));
  } catch {
    return [];
  }
}

export async function getLocalTrackBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDb();
    const row = await new Promise<StoredLocalTrack | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as StoredLocalTrack | undefined);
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
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadFavoriteIds(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return ['phonk-drift-silvia', 'phonk-nightrun-tunnel', 'phonk-brazilian-rotor'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavoriteIds(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedFx(): AudioFxState {
  try {
    const raw = localStorage.getItem(FX_KEY);
    if (!raw) return DEFAULT_FX_STATE;
    const parsed = JSON.parse(raw) as Partial<AudioFxState>;
    return {
      ...DEFAULT_FX_STATE,
      ...parsed,
      eq: {
        ...DEFAULT_FX_STATE.eq,
        ...(parsed.eq || {}),
      },
    };
  } catch {
    return DEFAULT_FX_STATE;
  }
}

export function saveFxState(fx: AudioFxState): void {
  try {
    localStorage.setItem(FX_KEY, JSON.stringify(fx));
  } catch {
    // Ignore storage quota errors
  }
}
