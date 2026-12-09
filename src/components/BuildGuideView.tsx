import React, { useState } from 'react';
import { Check, Copy, FileCode2, GitBranch, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export const BuildGuideView: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const webWorkflowPath = '.github/workflows/build.yml';
  const apkWorkflowPath = '.github/workflows/build-android-apk.yml';

  return (
    <section className="rounded-3xl bg-[#141418] border border-white/[0.08] p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">البناء عبر GitHub Actions من الهاتف</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            المشروع مهيأ بالكامل بملفات YAML لبناء نسخة الويب PWA وملف Android APK دون الحاجة لحاسوب
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Included Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#1C1C22] border border-white/[0.06] p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="font-mono text-xs text-white truncate" dir="ltr">
                {webWorkflowPath}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('web', webWorkflowPath)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              aria-label="نسخ مسار ملف البناء"
            >
              {copiedId === 'web' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            يفحص الأنواع ويُنتج حزمة الإنتاج PWA داخل مجلد <span className="font-mono text-zinc-200">dist</span>، ويرفعها كـ Artifact أو ينشرها مباشرة على GitHub Pages.
          </p>
        </div>

        <div className="rounded-2xl bg-[#1C1C22] border border-white/[0.06] p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="font-mono text-xs text-white truncate" dir="ltr">
                {apkWorkflowPath}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('apk', apkWorkflowPath)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
              aria-label="نسخ مسار ملف APK"
            >
              {copiedId === 'apk' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            يبني تطبيق أندرويد حقيقي (<span className="font-mono text-zinc-200">app-debug.apk</span>) باستخدام Capacitor و Gradle على خوادم GitHub، لتقوم بتحميل الـ APK مباشرة لهاتفك من تبويب Actions.
          </p>
        </div>
      </div>

      {/* Step-by-step phone instructions */}
      <div className="rounded-2xl bg-[#0F0F12] border border-white/[0.06] p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="w-4 h-4 text-rose-500" />
          <h3 className="text-sm font-semibold text-white">خطوات التشغيل من الهاتف فقط</h3>
        </div>
        <ol className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
          <li>
            1. ارفع ملفات المشروع إلى مستودعك على GitHub (عبر تطبيق GitHub للهاتف أو متصفح الجوال أو Termux).
          </li>
          <li>
            2. افتح تبويب <span className="font-semibold text-white">Actions</span> داخل المستودع على GitHub.
          </li>
          <li>
            3. اختر <span className="font-mono text-rose-400">Build Web &amp; PWA</span> أو{' '}
            <span className="font-mono text-rose-400">Build Android APK</span> واضغط{' '}
            <span className="font-semibold text-white">Run workflow</span>.
          </li>
          <li>
            4. بعد انتهاء البناء (حوالي دقيقتين)، انزل إلى قسم{' '}
            <span className="font-semibold text-white">Artifacts</span> وحمّل ملف{' '}
            <span className="font-mono text-zinc-200">phonkflow-android-apk</span> أو{' '}
            <span className="font-mono text-zinc-200">phonkflow-web-dist</span> مباشرة على هاتفك.
          </li>
        </ol>
      </div>
    </section>
  );
};
