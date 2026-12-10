import React, { useEffect, useRef } from 'react';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import { VisualizerConfig } from '../types/void';

interface VoidVisualizerProps {
  isPlaying: boolean;
  config: VisualizerConfig;
  getFrequencyData: (out: Uint8Array<ArrayBuffer>) => boolean;
  getTimeDomainData: (out: Uint8Array<ArrayBuffer>) => boolean;
  height?: number;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

export const VoidVisualizer: React.FC<VoidVisualizerProps> = ({
  isPlaying,
  config,
  getFrequencyData,
  getTimeDomainData,
  height = 68,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { activeTheme, config: themeConfig } = useTheme();
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
    };
    resize();

    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: 34 }, () => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.004,
        vy: -0.002 - Math.random() * 0.006,
        size: 1.5 + Math.random() * 2.5,
      }));
    }

    const freqData = new Uint8Array(new ArrayBuffer(128));
    const timeData = new Uint8Array(new ArrayBuffer(128));
    let rafId = 0;
    let phase = 0;

    const baseColor =
      themeConfig.visualizerColorMode === 'custom'
        ? themeConfig.customVisualizerColor
        : activeTheme.accent;

    const draw = () => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const hasFreq = isPlaying && getFrequencyData(freqData);
      const hasTime = isPlaying && getTimeDomainData(timeData);
      const sens = config.sensitivity;
      phase += 0.035 * config.speed;

      // Compute normalized energy
      let energySum = 0;
      for (let i = 0; i < 48; i++) {
        const raw = hasFreq ? freqData[i] / 255 : isPlaying ? 0.25 + 0.2 * Math.sin(phase + i * 0.3) : 0.06;
        energySum += raw;
      }
      const avgEnergy = Math.min(1.5, (energySum / 48) * sens);

      const getBarColor = (idx: number, total: number, alpha = 0.92) => {
        if (themeConfig.visualizerColorMode === 'spectrum') {
          const hue = Math.round((idx / total) * 280 + phase * 18) % 360;
          return `hsla(${hue}, 88%, 62%, ${alpha})`;
        }
        return idx % 5 === 0 ? hexToRgba(activeTheme.accent2, alpha) : hexToRgba(baseColor, alpha);
      };

      if (config.style === 'bars' || config.style === 'minimal_eq') {
        const count = config.style === 'minimal_eq' ? 16 : 36;
        const gap = Math.max(2 * dpr, w * 0.008);
        const barW = Math.max(2 * dpr, (w - gap * (count - 1)) / count);

        for (let i = 0; i < count; i++) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / count) * 52));
          const val = hasFreq
            ? (freqData[bin] / 255) * sens
            : isPlaying
              ? (0.28 + 0.16 * Math.sin(phase * 1.4 + i * 0.45)) * sens
              : 0.08;
          const clamped = Math.max(0.06, Math.min(1, val));
          const barH = clamped * h * 0.88;
          const x = i * (barW + gap);
          const y = h - barH;
          ctx.fillStyle = getBarColor(i, count, config.style === 'minimal_eq' ? 0.85 : 0.95);
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, Math.min(4 * dpr, barW / 2));
          ctx.fill();
        }
      } else if (config.style === 'spectrum') {
        ctx.beginPath();
        ctx.moveTo(0, h);
        const pts = 44;
        for (let i = 0; i <= pts; i++) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / pts) * 58));
          const val = hasFreq
            ? (freqData[bin] / 255) * sens
            : isPlaying
              ? (0.3 + 0.18 * Math.sin(phase + i * 0.35)) * sens
              : 0.06;
          const x = (i / pts) * w;
          const y = h - Math.min(0.95, Math.max(0.05, val)) * h * 0.88;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, hexToRgba(baseColor, 0.72));
        grad.addColorStop(0.5, hexToRgba(activeTheme.accent2, 0.72));
        grad.addColorStop(1, hexToRgba(baseColor, 0.72));
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2 * dpr;
        ctx.stroke();
      } else if (config.style === 'waveform') {
        ctx.beginPath();
        const len = 64;
        for (let i = 0; i < len; i++) {
          const sample = hasTime
            ? ((timeData[i] - 128) / 128) * sens
            : isPlaying
              ? Math.sin(phase * 2 + i * 0.35) * 0.25 * sens
              : 0;
          const x = (i / (len - 1)) * w;
          const y = h / 2 + Math.max(-0.9, Math.min(0.9, sample)) * (h * 0.42);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = themeConfig.visualizerColorMode === 'spectrum' ? activeTheme.accent2 : baseColor;
        ctx.lineWidth = 2.4 * dpr;
        ctx.stroke();
      } else if (config.style === 'circular') {
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.24;
        const bars = 36;
        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2 + phase * 0.25;
          const bin = Math.min(freqData.length - 1, Math.floor((i / bars) * 42));
          const val = hasFreq
            ? (freqData[bin] / 255) * sens
            : isPlaying
              ? (0.25 + 0.15 * Math.sin(phase + i)) * sens
              : 0.08;
          const len = Math.max(4 * dpr, val * Math.min(w, h) * 0.22);
          const x1 = cx + Math.cos(angle) * baseR;
          const y1 = cy + Math.sin(angle) * baseR;
          const x2 = cx + Math.cos(angle) * (baseR + len);
          const y2 = cy + Math.sin(angle) * (baseR + len);
          ctx.strokeStyle = getBarColor(i, bars, 0.95);
          ctx.lineWidth = 2.2 * dpr;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      } else if (config.style === 'particles') {
        const boost = 1 + avgEnergy * 2.5 * config.speed;
        particlesRef.current.forEach((p, idx) => {
          p.x += p.vx * boost;
          p.y += p.vy * boost;
          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;

          ctx.fillStyle = getBarColor(idx, particlesRef.current.length, 0.88);
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.size * dpr * (0.8 + avgEnergy * 0.6), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, config, getFrequencyData, getTimeDomainData, activeTheme, themeConfig]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        height: `${height}px`,
        backgroundColor: hexToRgba(activeTheme.bg, config.bgOpacity * 0.45),
      }}
      className={`w-full rounded-xl block ${className}`}
      aria-hidden="true"
    />
  );
};
