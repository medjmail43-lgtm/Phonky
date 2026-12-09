import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  isPlaying: boolean;
  getFrequencyData: (out: Uint8Array<ArrayBuffer>) => boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  getFrequencyData,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buffer = new ArrayBuffer(64);
    const data = new Uint8Array(buffer);
    let rafId = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const hasData = isPlaying && getFrequencyData(data);
      const barCount = 36;
      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const val = hasData ? data[Math.min(i, data.length - 1)] / 255 : 0.04;
        const barH = Math.max(3, val * (height - 4));
        const x = i * (barWidth + gap);
        const y = height - barH;

        ctx.fillStyle = val > 0.62 ? '#E11D48' : val > 0.32 ? '#FB7185' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 2);
        ctx.fill();
      }

      if (isPlaying) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, getFrequencyData]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="مؤشر ترددات الصوت المباشر"
      className="w-full h-12 block"
    />
  );
};
