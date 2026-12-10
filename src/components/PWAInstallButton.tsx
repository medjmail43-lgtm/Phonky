import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { t } = useI18n();
  const { activeTheme } = useTheme();

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
        style={{ backgroundColor: activeTheme.accent }}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{t.common.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          style={{
            backgroundColor: activeTheme.surface2,
            color: activeTheme.text,
            border: '1px solid var(--void-border)',
          }}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{t.common.installApp}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div
              className="w-full max-w-sm rounded-3xl p-6"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold" style={{ color: activeTheme.text }}>
                  {t.common.installApp} (iOS)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
                  style={{ color: activeTheme.muted }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: activeTheme.muted }}>
                Safari Share → Add to Home Screen
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[42px] rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: activeTheme.accent }}
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
