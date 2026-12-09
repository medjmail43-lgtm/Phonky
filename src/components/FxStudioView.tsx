import React from 'react';
import { RotateCcw } from 'lucide-react';
import { AudioFxState, EqBands, FxPresetId } from '../types/music';
import { FX_PRESETS } from '../data/builtInTracks';

interface FxStudioViewProps {
  fx: AudioFxState;
  onSelectPreset: (preset: FxPresetId) => void;
  onUpdateFx: (partial: Partial<AudioFxState>) => void;
  onUpdateEq: (band: keyof EqBands, value: number) => void;
  onReset: () => void;
}

export const FxStudioView: React.FC<FxStudioViewProps> = ({
  fx,
  onSelectPreset,
  onUpdateFx,
  onUpdateEq,
  onReset,
}) => {
  const presetKeys = Object.keys(FX_PRESETS) as FxPresetId[];
  const eqItems: { key: keyof EqBands; label: string; freq: string }[] = [
    { key: 'sub', label: 'Sub Bass', freq: '60 Hz' },
    { key: 'lowMid', label: 'Punch', freq: '230 Hz' },
    { key: 'mid', label: 'Cowbell', freq: '910 Hz' },
    { key: 'presence', label: 'Snare', freq: '3.6 kHz' },
    { key: 'air', label: 'Hi-Hat', freq: '12 kHz' },
  ];

  return (
    <section className="rounded-3xl bg-[#141418] border border-white/[0.08] p-4 sm:p-6 flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">استوديو مؤثرات الفونك و EQ</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            تأثيرات فورية على المقطوعات المدمجة وملفات هاتفك الصوتية
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#1C1C22] px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة ضبط</span>
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {presetKeys.map((key) => {
          const active = fx.preset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectPreset(key)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#1C1C22] text-zinc-300 hover:text-white border border-white/[0.06]'
              }`}
            >
              {FX_PRESETS[key].labelAr}
            </button>
          );
        })}
      </div>

      {/* Core Phonk Processors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#1C1C22] p-4 border border-white/[0.06]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-zinc-200">السرعة والنغمة (Speed / Pitch)</span>
            <span className="font-mono tabular-nums text-rose-400">{fx.speed.toFixed(2)}x</span>
          </div>
          <div dir="ltr" className="min-h-[44px] flex items-center">
            <input
              type="range"
              min={0.75}
              max={1.35}
              step={0.01}
              value={fx.speed}
              onChange={(e) => onUpdateFx({ speed: Number(e.target.value) })}
              className="w-full accent-rose-600 h-2 cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#1C1C22] p-4 border border-white/[0.06]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-zinc-200">تضخيم 808 (Bass Boost)</span>
            <span className="font-mono tabular-nums text-rose-400">+{fx.bassBoost} dB</span>
          </div>
          <div dir="ltr" className="min-h-[44px] flex items-center">
            <input
              type="range"
              min={0}
              max={14}
              step={0.5}
              value={fx.bassBoost}
              onChange={(e) => onUpdateFx({ bassBoost: Number(e.target.value) })}
              className="w-full accent-rose-600 h-2 cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#1C1C22] p-4 border border-white/[0.06]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-zinc-200">الصدى العميق (Reverb)</span>
            <span className="font-mono tabular-nums text-rose-400">
              {Math.round(fx.reverbMix * 100)}%
            </span>
          </div>
          <div dir="ltr" className="min-h-[44px] flex items-center">
            <input
              type="range"
              min={0}
              max={0.85}
              step={0.02}
              value={fx.reverbMix}
              onChange={(e) => onUpdateFx({ reverbMix: Number(e.target.value) })}
              className="w-full accent-rose-600 h-2 cursor-pointer"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#1C1C22] p-4 border border-white/[0.06]">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-medium text-zinc-200">تشبّع الكاسيت (Tape Drive)</span>
            <span className="font-mono tabular-nums text-rose-400">
              {Math.round(fx.saturation * 100)}%
            </span>
          </div>
          <div dir="ltr" className="min-h-[44px] flex items-center">
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={fx.saturation}
              onChange={(e) => onUpdateFx({ saturation: Number(e.target.value) })}
              className="w-full accent-rose-600 h-2 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* 5-Band Graphic EQ */}
      <div className="pt-2 border-t border-white/[0.08]">
        <h3 className="text-sm font-medium text-zinc-200 mb-3">معادل الترددات الخماسي (5-Band EQ)</h3>
        <div className="space-y-2.5">
          {eqItems.map((band) => {
            const val = fx.eq[band.key];
            return (
              <div
                key={band.key}
                className="flex items-center gap-3 rounded-xl bg-[#1C1C22]/70 px-3 py-1.5"
              >
                <div className="w-24 shrink-0">
                  <div className="text-xs font-medium text-zinc-200">{band.label}</div>
                  <div className="text-[11px] font-mono text-zinc-500">{band.freq}</div>
                </div>
                <div dir="ltr" className="flex-1 min-h-[44px] flex items-center">
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    onChange={(e) => onUpdateEq(band.key, Number(e.target.value))}
                    aria-label={`${band.label} ${band.freq}`}
                    className="w-full accent-rose-600 h-2 cursor-pointer"
                  />
                </div>
                <span className="w-14 text-left font-mono tabular-nums text-xs text-zinc-300 shrink-0">
                  {val > 0 ? `+${val}` : val} dB
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
