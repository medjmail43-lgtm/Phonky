import { AudioFxState, PhonkPattern, Track } from '../types/music';
import { getLocalTrackBlob } from '../utils/localLibraryDb';

type TimeCallback = (currentTime: number, duration: number) => void;
type EndCallback = () => void;

export class PhonkAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private mediaBus: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private shaper: WaveShaperNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private activeObjectUrl: string | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private currentTrack: Track | null = null;
  private fxState: AudioFxState | null = null;

  private isPlayingState = false;
  private synthStep = 0;
  private nextNoteTime = 0;
  private schedulerTimer: number | null = null;
  private progressTimer: number | null = null;
  private synthElapsed = 0;
  private lastTickPerf = 0;
  private volume = 0.85;

  private onTimeUpdate: TimeCallback | null = null;
  private onTrackEnded: EndCallback | null = null;

  public setCallbacks(onTimeUpdate: TimeCallback, onTrackEnded: EndCallback) {
    this.onTimeUpdate = onTimeUpdate;
    this.onTrackEnded = onTrackEnded;
  }

  private ensureContext() {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.synthBus = ctx.createGain();
    this.mediaBus = ctx.createGain();
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // Bass Boost lowshelf
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 95;
    this.bassFilter.gain.value = 3;

    // 5-band Parametric/Peaking EQ
    const freqs = [60, 230, 910, 3600, 12000];
    const types: BiquadFilterType[] = ['lowshelf', 'peaking', 'peaking', 'peaking', 'highshelf'];
    this.eqFilters = freqs.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = types[idx];
      f.frequency.value = freq;
      f.Q.value = 1.1;
      f.gain.value = 0;
      return f;
    });

    // Analog tape saturation
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.shaper.curve = this.makeSaturationCurve(0.25);

    // Dry/Wet Convolver Reverb
    this.dryGain = ctx.createGain();
    this.wetGain = ctx.createGain();
    this.dryGain.gain.value = 0.9;
    this.wetGain.gain.value = 0.14;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createReverbImpulse(ctx, 2.3, 2.8);

    // Output limiter + analyser
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -8;
    this.compressor.knee.value = 10;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.18;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.78;

    // Wire signal graph
    this.synthBus.connect(this.bassFilter);
    this.mediaBus.connect(this.bassFilter);

    let chain: AudioNode = this.bassFilter;
    for (const eq of this.eqFilters) {
      chain.connect(eq);
      chain = eq;
    }
    chain.connect(this.shaper);

    this.shaper.connect(this.dryGain);
    this.shaper.connect(this.convolver);
    this.convolver.connect(this.wetGain);

    this.dryGain.connect(this.compressor);
    this.wetGain.connect(this.compressor);

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Pre-generate crisp noise buffer for snares/hats
    const noiseLen = ctx.sampleRate * 1.0;
    this.noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Create HTMLAudioElement for local phone audio files
    const audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    // Allow pitch shifting naturally when Slowed/Speed Up is active
    (audioEl as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false;
    (audioEl as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = false;

    audioEl.addEventListener('ended', () => {
      this.isPlayingState = false;
      this.onTrackEnded?.();
    });

    audioEl.addEventListener('timeupdate', () => {
      if (this.currentTrack?.isLocal && this.audioEl) {
        this.onTimeUpdate?.(this.audioEl.currentTime, this.audioEl.duration || this.currentTrack.duration);
      }
    });

    this.mediaSource = ctx.createMediaElementSource(audioEl);
    this.mediaSource.connect(this.mediaBus);
    this.audioEl = audioEl;

    if (this.fxState) {
      this.applyFx(this.fxState);
    }
  }

  private makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const k = Math.max(0.05, amount) * 35;
    const samples = 2048;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private createReverbImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const n = (length - i) / length;
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(n, decay);
      }
    }
    return impulse;
  }

  public applyFx(fx: AudioFxState) {
    this.fxState = fx;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (this.bassFilter) {
      this.bassFilter.gain.setTargetAtTime(fx.bassBoost, now, 0.03);
    }
    if (this.eqFilters.length === 5) {
      const values = [fx.eq.sub, fx.eq.lowMid, fx.eq.mid, fx.eq.presence, fx.eq.air];
      this.eqFilters.forEach((f, idx) => {
        f.gain.setTargetAtTime(values[idx], now, 0.03);
      });
    }
    if (this.shaper) {
      this.shaper.curve = this.makeSaturationCurve(fx.saturation);
    }
    if (this.dryGain && this.wetGain) {
      const wet = Math.min(0.85, Math.max(0, fx.reverbMix));
      this.wetGain.gain.setTargetAtTime(wet, now, 0.04);
      this.dryGain.gain.setTargetAtTime(1 - wet * 0.35, now, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.playbackRate = fx.speed;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getFrequencyData(outArray: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(outArray);
    return true;
  }

  public async loadAndPlay(track: Track, startAt = 0): Promise<void> {
    this.ensureContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stopInternal();
    this.currentTrack = track;

    if (track.isLocal) {
      const blob = await getLocalTrackBlob(track.id);
      if (!blob || !this.audioEl) {
        return;
      }
      if (this.activeObjectUrl) {
        URL.revokeObjectURL(this.activeObjectUrl);
      }
      this.activeObjectUrl = URL.createObjectURL(blob);
      this.audioEl.src = this.activeObjectUrl;
      this.audioEl.playbackRate = this.fxState?.speed ?? 1.0;
      this.audioEl.currentTime = startAt;
      await this.audioEl.play();
      this.isPlayingState = true;
    } else {
      this.synthElapsed = startAt;
      this.synthStep = Math.floor((startAt * ((track.pattern?.bpm || 140) / 60) * 4)) % 16;
      this.startSynthLoop();
      this.isPlayingState = true;
    }
  }

  public async togglePlayPause(track: Track): Promise<boolean> {
    this.ensureContext();
    if (!this.ctx) return false;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.currentTrack || this.currentTrack.id !== track.id) {
      await this.loadAndPlay(track, 0);
      return true;
    }

    if (this.isPlayingState) {
      this.pause();
      return false;
    } else {
      await this.resume();
      return true;
    }
  }

  public pause() {
    this.isPlayingState = false;
    if (this.currentTrack?.isLocal && this.audioEl) {
      this.audioEl.pause();
    } else {
      this.stopTimers();
    }
  }

  public async resume() {
    if (!this.currentTrack) return;
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.currentTrack.isLocal && this.audioEl) {
      await this.audioEl.play();
      this.isPlayingState = true;
    } else {
      this.startSynthLoop();
      this.isPlayingState = true;
    }
  }

  public seek(seconds: number) {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(seconds, this.currentTrack.duration));
    if (this.currentTrack.isLocal && this.audioEl) {
      this.audioEl.currentTime = clamped;
    } else {
      this.synthElapsed = clamped;
      this.synthStep = Math.floor(clamped * ((this.currentTrack.pattern?.bpm || 140) / 60) * 4) % 16;
      this.onTimeUpdate?.(this.synthElapsed, this.currentTrack.duration);
    }
  }

  private stopInternal() {
    this.stopTimers();
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.isPlayingState = false;
  }

  private stopTimers() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  private startSynthLoop() {
    if (!this.ctx) return;
    this.stopTimers();
    this.nextNoteTime = this.ctx.currentTime + 0.04;
    this.lastTickPerf = performance.now();

    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || !this.currentTrack?.pattern || !this.isPlayingState) return;
      const speed = this.fxState?.speed ?? 1.0;
      const effectiveBpm = this.currentTrack.pattern.bpm * speed;
      const stepDuration = 60 / effectiveBpm / 4; // 16th note

      while (this.nextNoteTime < this.ctx.currentTime + 0.11) {
        this.scheduleStep(this.currentTrack.pattern, this.synthStep, this.nextNoteTime, speed);
        this.nextNoteTime += stepDuration;
        this.synthStep = (this.synthStep + 1) % 16;
      }
    }, 25);

    this.progressTimer = window.setInterval(() => {
      if (!this.currentTrack || !this.isPlayingState) return;
      const now = performance.now();
      const dt = (now - this.lastTickPerf) / 1000;
      this.lastTickPerf = now;
      const speed = this.fxState?.speed ?? 1.0;
      this.synthElapsed += dt * speed;

      if (this.synthElapsed >= this.currentTrack.duration) {
        this.synthElapsed = this.currentTrack.duration;
        this.onTimeUpdate?.(this.synthElapsed, this.currentTrack.duration);
        this.stopInternal();
        this.onTrackEnded?.();
        return;
      }

      this.onTimeUpdate?.(this.synthElapsed, this.currentTrack.duration);
    }, 100);
  }

  private scheduleStep(pattern: PhonkPattern, step: number, time: number, speed: number) {
    if (!this.ctx || !this.synthBus) return;
    // Pitch shift subtly tracks speed for authentic Slowed+Reverb / SpeedUp feel
    const pitchFactor = Math.pow(speed, 0.72);

    const kick = pattern.kickSteps[step];
    if (kick) this.triggerKick(time, pitchFactor);

    const snare = pattern.snareSteps[step];
    if (snare) this.triggerSnare(time, snare === 2);

    const hat = pattern.hatSteps[step];
    if (hat) {
      if (hat === 2) {
        const stepSec = 60 / (pattern.bpm * speed) / 4;
        this.triggerHat(time, false, 0.22);
        this.triggerHat(time + stepSec * 0.5, false, 0.16);
      } else {
        this.triggerHat(time, hat === 3, 0.24);
      }
    }

    const bassFreq = pattern.bassSteps[step];
    if (bassFreq > 0) {
      this.trigger808Bass(time, bassFreq * pitchFactor, pattern.drive);
    }

    const cowbellFreq = pattern.cowbellSteps[step];
    if (cowbellFreq > 0) {
      this.triggerCowbell(time, cowbellFreq * pitchFactor, pattern.cowbellTone);
    }
  }

  private triggerKick(time: number, pitchFactor: number) {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145 * pitchFactor, time);
    osc.frequency.exponentialRampToValueAtTime(42 * pitchFactor, time + 0.11);

    gain.gain.setValueAtTime(0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.synthBus);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private trigger808Bass(time: number, freq: number, drive: number) {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const clip = this.ctx.createWaveShaper();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.12, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.045);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    clip.curve = this.makeSaturationCurve(drive);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.68, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.48);

    osc.connect(clip);
    sub.connect(clip);
    clip.connect(gain);
    gain.connect(this.synthBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + 0.5);
    sub.stop(time + 0.5);
  }

  private triggerCowbell(time: number, freq: number, tone: 'classic' | 'dark' | 'metallic') {
    if (!this.ctx || !this.synthBus) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    const ratio = tone === 'metallic' ? 1.515 : tone === 'dark' ? 1.44 : 1.481;
    osc1.type = 'square';
    osc2.type = tone === 'dark' ? 'triangle' : 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * ratio, time);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(tone === 'dark' ? freq * 1.7 : freq * 2.1, time);
    bp.Q.value = tone === 'metallic' ? 3.4 : 2.3;

    gain.gain.setValueAtTime(0.34, time);
    gain.gain.exponentialRampToValueAtTime(0.045, time + 0.075);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(gain);
    gain.connect(this.synthBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.27);
    osc2.stop(time + 0.27);
  }

  private triggerSnare(time: number, layeredClap: boolean) {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(layeredClap ? 1250 : 950, time);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(layeredClap ? 0.5 : 0.38, time);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + (layeredClap ? 0.19 : 0.14));

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.synthBus);
    noise.start(time);
    noise.stop(time + 0.2);

    // Body punch
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, time);
    body.frequency.exponentialRampToValueAtTime(92, time + 0.08);
    bGain.gain.setValueAtTime(0.32, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    body.connect(bGain);
    bGain.connect(this.synthBus);
    body.start(time);
    body.stop(time + 0.11);
  }

  private triggerHat(time: number, isOpen: boolean, level: number) {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (isOpen ? 0.22 : 0.045));

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.synthBus);
    noise.start(time);
    noise.stop(time + (isOpen ? 0.24 : 0.055));
  }

  public dispose() {
    this.stopInternal();
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
