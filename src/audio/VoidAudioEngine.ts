import { EQ_BAND_FREQS } from '../data/presetsAndTracks';
import { AudioSettingsState, PhonkPattern, Track } from '../types/void';
import { getLocalTrackBlob } from '../utils/voidDb';

type TimeCallback = (currentTime: number, duration: number) => void;
type EndCallback = () => void;

export class VoidAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crossfadeGain: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private mediaBus: GainNode | null = null;

  private bassFilter: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private shaper: WaveShaperNode | null = null;

  // Virtualizer (Haas micro-delay + wet stereo width)
  private virtualizerDry: GainNode | null = null;
  private virtualizerWet: GainNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private delayL: DelayNode | null = null;
  private delayR: DelayNode | null = null;

  // Convolver Reverb
  private reverbDry: GainNode | null = null;
  private reverbWet: GainNode | null = null;
  private convolver: ConvolverNode | null = null;

  // Balance & Normalization Limiter & Analyser
  private panner: StereoPannerNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiterBypassDry: GainNode | null = null;
  private limiterWet: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private activeObjectUrl: string | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private currentTrack: Track | null = null;
  private audioSettings: AudioSettingsState | null = null;

  private isPlayingState = false;
  private synthStep = 0;
  private nextNoteTime = 0;
  private schedulerTimer: number | null = null;
  private progressTimer: number | null = null;
  private synthElapsed = 0;
  private lastTickPerf = 0;
  private volume = 0.88;

  private onTimeUpdate: TimeCallback | null = null;
  private onTrackEnded: EndCallback | null = null;

  public setCallbacks(onTimeUpdate: TimeCallback, onTrackEnded: EndCallback) {
    this.onTimeUpdate = onTimeUpdate;
    this.onTrackEnded = onTrackEnded;
  }

  private ensureContext() {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.synthBus = ctx.createGain();
    this.mediaBus = ctx.createGain();
    this.crossfadeGain = ctx.createGain();
    this.crossfadeGain.gain.value = 1.0;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // 1. Bass Boost Lowshelf (85 Hz)
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 85;
    this.bassFilter.gain.value = 6;

    // 2. 10-Band Equalizer
    this.eqFilters = EQ_BAND_FREQS.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = idx === 0 ? 'lowshelf' : idx === EQ_BAND_FREQS.length - 1 ? 'highshelf' : 'peaking';
      f.frequency.value = freq;
      f.Q.value = 1.25;
      f.gain.value = 0;
      return f;
    });

    // 3. Analog Saturation WaveShaper
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.shaper.curve = this.makeSaturationCurve(0.25);

    // 4. Stereo Virtualizer (Haas spatial delay network)
    this.virtualizerDry = ctx.createGain();
    this.virtualizerWet = ctx.createGain();
    this.virtualizerDry.gain.value = 1;
    this.virtualizerWet.gain.value = 0.3;

    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);
    this.delayL = ctx.createDelay(0.05);
    this.delayR = ctx.createDelay(0.05);
    this.delayL.delayTime.value = 0.004;
    this.delayR.delayTime.value = 0.013;

    // 5. Convolver Reverb
    this.reverbDry = ctx.createGain();
    this.reverbWet = ctx.createGain();
    this.reverbDry.gain.value = 0.9;
    this.reverbWet.gain.value = 0.16;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createReverbImpulse(ctx, 2.2, 2.7);

    // 6. Stereo Panner (Balance)
    this.panner = ctx.createStereoPanner();
    this.panner.pan.value = 0;

    // 7. Volume Normalization / Limiter
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -10;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.2;

    this.limiterWet = ctx.createGain();
    this.limiterBypassDry = ctx.createGain();
    this.limiterWet.gain.value = 1;
    this.limiterBypassDry.gain.value = 0;

    // 8. Real-time Analyser
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;

    // Signal Routing Graph
    this.synthBus.connect(this.bassFilter);
    this.mediaBus.connect(this.bassFilter);

    let chain: AudioNode = this.bassFilter;
    for (const eq of this.eqFilters) {
      chain.connect(eq);
      chain = eq;
    }
    chain.connect(this.shaper);

    // Virtualizer parallel path
    this.shaper.connect(this.virtualizerDry);
    this.shaper.connect(this.splitter);
    this.splitter.connect(this.delayL, 0);
    this.splitter.connect(this.delayR, 1);
    this.delayL.connect(this.merger, 0, 1);
    this.delayR.connect(this.merger, 0, 0);
    this.merger.connect(this.virtualizerWet);

    const postVirt = ctx.createGain();
    this.virtualizerDry.connect(postVirt);
    this.virtualizerWet.connect(postVirt);

    // Reverb parallel path
    postVirt.connect(this.reverbDry);
    postVirt.connect(this.convolver);
    this.convolver.connect(this.reverbWet);

    const postVerb = ctx.createGain();
    this.reverbDry.connect(postVerb);
    this.reverbWet.connect(postVerb);

    // Panner -> Limiter -> Crossfade -> Master -> Analyser -> Destination
    postVerb.connect(this.panner);

    this.panner.connect(this.compressor);
    this.compressor.connect(this.limiterWet);
    this.panner.connect(this.limiterBypassDry);

    this.limiterWet.connect(this.crossfadeGain);
    this.limiterBypassDry.connect(this.crossfadeGain);

    this.crossfadeGain.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Generate crisp noise buffer
    const noiseLen = ctx.sampleRate * 1.0;
    this.noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // HTMLAudioElement for local files
    const audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.addEventListener('ended', () => {
      this.isPlayingState = false;
      this.onTrackEnded?.();
    });
    audioEl.addEventListener('timeupdate', () => {
      if (this.currentTrack?.isLocal && this.audioEl) {
        this.onTimeUpdate?.(
          this.audioEl.currentTime,
          this.audioEl.duration || this.currentTrack.duration
        );
      }
    });

    this.mediaSource = ctx.createMediaElementSource(audioEl);
    this.mediaSource.connect(this.mediaBus);
    this.audioEl = audioEl;

    if (this.audioSettings) {
      this.applySettings(this.audioSettings);
    }
  }

  private makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const k = Math.max(0.02, amount) * 38;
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

  public applySettings(s: AudioSettingsState) {
    this.audioSettings = s;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (this.bassFilter) {
      const bassGain = s.bassBoostEnabled ? s.bassBoost : 0;
      this.bassFilter.gain.setTargetAtTime(bassGain, now, 0.03);
    }

    if (this.eqFilters.length === 10) {
      this.eqFilters.forEach((f, idx) => {
        const val = s.eqEnabled ? s.eqBands[idx] ?? 0 : 0;
        f.gain.setTargetAtTime(val, now, 0.03);
      });
    }

    if (this.shaper) {
      this.shaper.curve = this.makeSaturationCurve(s.saturation);
    }

    if (this.virtualizerDry && this.virtualizerWet) {
      const virt = s.virtualizerEnabled ? Math.min(0.8, Math.max(0, s.virtualizer)) : 0;
      this.virtualizerWet.gain.setTargetAtTime(virt * 0.65, now, 0.03);
      this.virtualizerDry.gain.setTargetAtTime(1 - virt * 0.25, now, 0.03);
    }

    if (this.reverbDry && this.reverbWet) {
      const wet = Math.min(0.85, Math.max(0, s.reverbMix));
      this.reverbWet.gain.setTargetAtTime(wet, now, 0.04);
      this.reverbDry.gain.setTargetAtTime(1 - wet * 0.3, now, 0.04);
    }

    if (this.panner) {
      this.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, s.balance)), now, 0.02);
    }

    if (this.limiterWet && this.limiterBypassDry) {
      this.limiterWet.gain.setTargetAtTime(s.normalizeVolume ? 1 : 0, now, 0.03);
      this.limiterBypassDry.gain.setTargetAtTime(s.normalizeVolume ? 0 : 1, now, 0.03);
    }

    if (this.audioEl) {
      this.audioEl.playbackRate = s.speed;
      const elWithPitch = this.audioEl as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      elWithPitch.preservesPitch = s.preservePitch;
      elWithPitch.webkitPreservesPitch = s.preservePitch;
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

  public getTimeDomainData(outArray: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(outArray);
    return true;
  }

  public async loadAndPlay(track: Track, startAt = 0): Promise<void> {
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const fadeSec = this.audioSettings?.crossfadeSeconds ?? 0;
    if (this.crossfadeGain && fadeSec > 0.2) {
      const now = this.ctx.currentTime;
      this.crossfadeGain.gain.cancelScheduledValues(now);
      this.crossfadeGain.gain.setValueAtTime(0.05, now);
      this.crossfadeGain.gain.linearRampToValueAtTime(1.0, now + Math.min(fadeSec, 2.5));
    }

    this.stopInternal();
    this.currentTrack = track;

    if (track.isLocal) {
      const blob = await getLocalTrackBlob(track.id);
      if (!blob || !this.audioEl) return;
      if (this.activeObjectUrl) {
        URL.revokeObjectURL(this.activeObjectUrl);
      }
      this.activeObjectUrl = URL.createObjectURL(blob);
      this.audioEl.src = this.activeObjectUrl;
      this.audioEl.playbackRate = this.audioSettings?.speed ?? 1.0;
      const elWithPitch = this.audioEl as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      const preserve = this.audioSettings?.preservePitch ?? false;
      elWithPitch.preservesPitch = preserve;
      elWithPitch.webkitPreservesPitch = preserve;
      this.audioEl.currentTime = startAt;
      await this.audioEl.play();
      this.isPlayingState = true;
    } else {
      this.synthElapsed = startAt;
      this.synthStep = Math.floor(startAt * ((track.pattern?.bpm || 140) / 60) * 4) % 16;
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
      this.synthStep =
        Math.floor(clamped * ((this.currentTrack.pattern?.bpm || 140) / 60) * 4) % 16;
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
      const speed = this.audioSettings?.speed ?? 1.0;
      const effectiveBpm = this.currentTrack.pattern.bpm * speed;
      const stepDuration = 60 / effectiveBpm / 4;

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
      const speed = this.audioSettings?.speed ?? 1.0;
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
    const preserve = this.audioSettings?.preservePitch ?? false;
    const pitchFactor = preserve ? 1.0 : Math.pow(speed, 0.72);

    if (pattern.kickSteps[step]) this.triggerKick(time, pitchFactor);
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
    if (bassFreq > 0) this.trigger808Bass(time, bassFreq * pitchFactor, pattern.drive);
    const cowbellFreq = pattern.cowbellSteps[step];
    if (cowbellFreq > 0)
      this.triggerCowbell(time, cowbellFreq * pitchFactor, pattern.cowbellTone);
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
