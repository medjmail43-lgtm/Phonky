import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useI18n();
  const { activeTheme } = useTheme();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 start-4 z-40 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium shadow-lg"
      style={{
        backgroundColor: activeTheme.surface2,
        color: activeTheme.text,
        border: '1px solid var(--void-border)',
      }}
    >
      <WifiOff className="w-3.5 h-3.5" style={{ color: activeTheme.accent }} />
      <span>{t.common.offlineBadge}</span>
    </div>
  );
};
