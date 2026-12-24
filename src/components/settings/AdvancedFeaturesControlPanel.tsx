"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Mic,
  MonitorPlay,
  Power,
  QrCode,
  Radio,
  ScanLine,
  Search,
  ShieldCheck,
  Sliders,
  Smile,
  Stethoscope,
  UserCheck,
  Wifi,
} from "lucide-react";
import {
  ADVANCED_FEATURES_META,
  useFeatureFlags,
  type FeatureFlagKey,
} from "@/store/FeatureFlagsContext";
import { useHis } from "@/store/HisContext";
import { Badge } from "@/components/ui/UiKit";

const FEATURE_ICONS: Record<FeatureFlagKey, React.ComponentType<{ className?: string }>> = {
  cdssSafetyGuard: Stethoscope,
  news2SepsisRadar: Activity,
  commandCenterTwin: Radio,
  zeroAppPatientPortal: QrCode,
  revenueLeakageShield: ShieldCheck,
  offlineFirstSync: Wifi,
  anatomyBodyMap: UserCheck,
  voiceDictation: Mic,
  dentalOdontogram: Smile,
  pacsAndIcuWaveforms: ScanLine,
  tvQueueDisplay: MonitorPlay,
  quickCommandPalette: Search,
  radiologyModule: ScanLine,
};

export function AdvancedFeaturesControlPanel() {
  const { flags, enabledCount, totalCount, toggleFlag, applyPreset } = useFeatureFlags();
  const { notify } = useHis();

  const handleToggle = (key: FeatureFlagKey, titleAr: string) => {
    const nextEnabled = !flags[key];
    toggleFlag(key);
    notify(
      nextEnabled ? "success" : "info",
      nextEnabled ? `تم تشغيل ميزة: ${titleAr}` : `تم إيقاف ميزة: ${titleAr}`,
      nextEnabled
        ? "الميزة الآن نشطة وتعمل فوراً في شاشات النظام المرتبطة بها."
        : "تم إخفاء وإيقاف الميزة مؤقتاً ويمكنك إعادة تشغيلها في أي وقت."
    );
  };

  const handlePreset = (preset: "enterprise" | "pro" | "basic", label: string) => {
    applyPreset(preset);
    notify(
      "success",
      `تم تطبيق باقة: ${label}`,
      "تم تحديث حالة جميع المزايا المتقدمة عبر النظام بالكامل."
    );
  };

  return (
    <div className="space-y-5">
      {/* Clean Minimal Control Header */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  مركز التحكم في المزايا المتقدمة
                </h2>
                <Badge variant={enabledCount === totalCount ? "emerald" : enabledCount > 0 ? "teal" : "slate"}>
                  {enabledCount} / {totalCount} مُفعّلة
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                شغّل أو أوقف أي ميزة متقدمة بضغطة زر حسب باقة المستشفى — ينعكس التغيير فوراً في جميع الشاشات.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handlePreset("enterprise", "المؤسسات (Enterprise — 12 ميزة)")}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer"
            >
              تفعيل الكل (12)
            </button>
            <button
              type="button"
              onClick={() => handlePreset("pro", "الاحترافية (Pro — 8 مزايا)")}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              باقة Pro (8)
            </button>
            <button
              type="button"
              onClick={() => handlePreset("basic", "الأساسية (إيقاف الكل)")}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1"
            >
              <Power className="w-3.5 h-3.5" />
              إيقاف الكل
            </button>
          </div>
        </div>
      </div>

      {/* 12 Clean Minimal Feature Toggle Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ADVANCED_FEATURES_META.map((feat, idx) => {
          const Icon = FEATURE_ICONS[feat.key];
          const enabled = flags[feat.key];

          return (
            <div
              key={feat.key}
              className={`rounded-2xl p-4 sm:p-5 border transition-all duration-150 flex flex-col justify-between gap-3.5 ${
                enabled
                  ? "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                  : "bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/70 opacity-75"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                        enabled
                          ? "bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-slate-400">
                          #{idx + 1}
                        </span>
                        <Badge variant={feat.tier === "enterprise" ? "indigo" : "slate"}>
                          {feat.tier === "enterprise" ? "Enterprise" : "Pro"}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                        {feat.titleAr}
                      </h3>
                    </div>
                  </div>

                  {/* Clean Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`تشغيل أو إيقاف ${feat.titleAr}`}
                    onClick={() => handleToggle(feat.key, feat.titleAr)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer ${
                      enabled ? "bg-teal-600" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
                        enabled ? "-translate-x-6" : "-translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feat.descriptionAr}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate">
                  {feat.whereUsedAr}
                </span>

                {enabled ? (
                  <Link
                    href={feat.href}
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline shrink-0"
                  >
                    <span>فتح</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    متوقف
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
