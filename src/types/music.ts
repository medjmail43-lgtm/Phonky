export type PhonkStyle =
  | 'Drift Phonk'
  | 'Memphis Tape'
  | 'Brazilian Phonk'
  | 'Night Phonk'
  | 'House Phonk'
  | 'Local Audio';

export interface PhonkPattern {
  /** Base tempo in beats per minute */
  bpm: number;
  /** 16-step cowbell frequencies in Hz (0 = rest) */
  cowbellSteps: number[];
  /** 16-step 808 sub bass frequencies in Hz (0 = rest) */
  bassSteps: number[];
  /** 16-step kick hits (1 = hit, 0 = rest) */
  kickSteps: number[];
  /** 16-step snare/clap hits (1 = snare, 2 = layered clap, 0 = rest) */
  snareSteps: number[];
  /** 16-step hi-hat hits (1 = closed, 2 = fast 32nd roll, 3 = open, 0 = rest) */
  hatSteps: number[];
  /** 808 distortion drive (0.1 to 1.0) */
  drive: number;
  /** Synth timbre variant */
  cowbellTone: 'classic' | 'dark' | 'metallic';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  style: PhonkStyle;
  bpm: number;
  duration: number;
  coverUrl: string;
  isLocal: boolean;
  isFavorite: boolean;
  pattern?: PhonkPattern;
  mimeType?: string;
}

export interface EqBands {
  sub: number;      // 60 Hz
  lowMid: number;   // 230 Hz
  mid: number;      // 910 Hz
  presence: number; // 3.6 kHz
  air: number;      // 12 kHz
}

export type FxPresetId = 'normal' | 'slowed' | 'speedup' | 'basshead' | 'memphis';

export interface AudioFxState {
  speed: number;       // 0.75 - 1.35
  reverbMix: number;   // 0.0 - 0.85
  bassBoost: number;   // 0 - 14 dB
  saturation: number;  // 0.0 - 1.0
  eq: EqBands;
  preset: FxPresetId;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type AppTab = 'player' | 'library' | 'fx' | 'build';
