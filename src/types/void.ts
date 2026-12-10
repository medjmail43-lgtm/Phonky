export type SupportedLanguage = 'ar' | 'en' | 'pt' | 'es' | 'ru' | 'fr';

export type NavTab = 'home' | 'library' | 'playlists' | 'search' | 'settings';

export type LibrarySubTab =
  | 'songs'
  | 'albums'
  | 'artists'
  | 'genres'
  | 'folders'
  | 'favorites'
  | 'recent'
  | 'most_played';

export type LibrarySortBy = 'title' | 'artist' | 'addedAt' | 'playCount' | 'duration';

export type PlayerLayoutId = 'classic' | 'vinyl' | 'fullart' | 'minimal' | 'neon';

export type VisualizerStyleId =
  | 'bars'
  | 'circular'
  | 'waveform'
  | 'particles'
  | 'minimal_eq'
  | 'spectrum';

export type RepeatMode = 'off' | 'all' | 'one';

export type EqPresetId =
  | 'phonk'
  | 'brazilian_phonk'
  | 'drift_phonk'
  | 'deep_bass'
  | 'extra_bass'
  | 'hip_hop'
  | 'trap'
  | 'electronic'
  | 'rock'
  | 'pop'
  | 'classical'
  | 'jazz'
  | 'vocal'
  | 'balanced'
  | string;

export interface PhonkPattern {
  bpm: number;
  cowbellSteps: number[];
  bassSteps: number[];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
  drive: number;
  cowbellTone: 'classic' | 'dark' | 'metallic';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  folder: string;
  bpm: number;
  duration: number;
  coverUrl: string;
  isLocal: boolean;
  isFavorite: boolean;
  playCount: number;
  lastPlayedAt: number;
  addedAt: number;
  lyrics?: string;
  mimeType?: string;
  fileSize?: number;
  pattern?: PhonkPattern;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  coverUrl?: string;
  deletedAt?: number;
}

export interface EqualizerPreset {
  id: string;
  name: string;
  isCustom: boolean;
  bands: number[]; // 10 bands in dB (-12 to +12)
  bassBoost: number; // 0 to 15 dB
  virtualizer: number; // 0 to 1
  reverb: number; // 0 to 0.8
  saturation: number; // 0 to 1
}

export interface AudioSettingsState {
  eqEnabled: boolean;
  eqBands: number[]; // 10 bands: [31, 62, 125, 250, 500, 1k, 2k, 4k, 8k, 16k]
  activePresetId: EqPresetId;
  bassBoostEnabled: boolean;
  bassBoost: number; // 0 - 15 dB
  virtualizerEnabled: boolean;
  virtualizer: number; // 0.0 - 1.0
  reverbMix: number; // 0.0 - 0.85
  saturation: number; // 0.0 - 1.0
  speed: number; // 0.5 - 1.5
  preservePitch: boolean;
  balance: number; // -1.0 to 1.0
  crossfadeSeconds: number; // 0 to 8
  normalizeVolume: boolean;
}

export interface ThemePalette {
  id: string;
  name: string;
  isLight: boolean;
  isCustom?: boolean;
  bg: string;
  surface: string;
  surface2: string;
  accent: string;
  accent2: string;
  text: string;
  muted: string;
}

export interface ThemeConfig {
  activeThemeId: string;
  customAccent: string | null;
  customBg: string | null;
  amoledMode: boolean;
  useGradientBg: boolean;
  dynamicArtworkBg: boolean;
  visualizerColorMode: 'theme' | 'custom' | 'spectrum';
  customVisualizerColor: string;
  savedCustomThemes: ThemePalette[];
}

export interface VisualizerConfig {
  style: VisualizerStyleId;
  sensitivity: number; // 0.5 to 2.0
  speed: number; // 0.5 to 2.0
  bgOpacity: number; // 0.1 to 0.9
}

export interface AppSettings {
  playerLayout: PlayerLayoutId;
  visualizer: VisualizerConfig;
  autoScanOnStart: boolean;
  minTrackDurationSec: number;
  excludedFolders: string[];
  resumePlayback: boolean;
  pauseOnDisconnect: boolean;
  gaplessPlayback: boolean;
  librarySortBy: LibrarySortBy;
  librarySortAsc: boolean;
}

export interface LyricLine {
  time: number; // seconds, -1 for unsynced plain lines
  text: string;
}
