"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileWarning,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  InsuranceClaimAudit,
  LeakageItem,
  RevenueShieldReport,
} from "@/utils/revenueShieldEngine";
import { Badge, Card } from "@/components/ui/UiKit";

export function RevenueShieldPanel({
  report,
  currency,
  onRecoverSingle,
  onRecoverAll,
}: {
  report: RevenueShieldReport;
  currency: string;
  onRecoverSingle: (item: LeakageItem) => void;
  onRecoverAll: (items: LeakageItem[]) => void;
}) {
  const [verifiedClaimIds, setVerifiedClaimIds] = useState<string[]>([]);

  const toggleVerifyClaim = (invId: string) => {
    setVerifiedClaimIds((prev) =>
      prev.includes(invId) ? prev.filter((id) => id !== invId) : [...prev, invId]
    );
  };

  return (
    <div className="space-y-5">
      {/* Executive ROI Banner */}
      <div className="rounded-[24px] border-2 border-teal-200/90 dark:border-teal-800/70 bg-gradient-to-l from-teal-50/90 via-white to-emerald-50/50 dark:from-teal-950/40 dark:via-[#0f172a] dark:to-[#0f172a] p-5 shadow-[0_14px_36px_-12px_rgba(13,148,136,0.18)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white flex items-center justify-center shadow-md shadow-teal-600/30 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  درع التسرب المالي وذكاء التأمين (Revenue Leakage & Claim Shield)
                </h2>
                <Badge variant={report.leakages.length > 0 ? "rose" : "emerald"}>
                  {report.leakages.length > 0
                    ? `${report.leakages.length} خدمات غير مفوترة`
                    : "0 تسرب مالي"}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                تدقيق آلي لحظي يكشف الخدمات المنفّذة بالعمليات والأشعة والمعمل والطوارئ والصيدلية ولم تُدرج بالفواتير، ويراجع مطالبات التأمين قبل الرفع لمنع الرفض (Claim Rejections).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 text-center">
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                إيرادات متسربة قابلة للاسترداد
              </p>
              <p className="text-lg font-black font-mono text-rose-600 dark:text-rose-400">
                {report.totalLeakedAmount.toLocaleString("en-US")} {currency}
              </p>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800/80 text-center">
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                جاهزية مطالبات التأمين
              </p>
              <p className="text-lg font-black font-mono text-teal-700 dark:text-teal-400">
                {report.cleanClaimRate}%
              </p>
            </div>

            {report.leakages.length > 0 && (
              <button
                type="button"
                onClick={() => onRecoverAll(report.leakages)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] hover:opacity-95 text-white text-xs font-extrabold shadow-md shadow-teal-600/35 transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>استرداد الكل فوراً ({report.leakages.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Two-Column Intelligence Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Revenue Leakage Detector */}
        <Card
          title={`كاشف التسرب المالي — خدمات منفّذة بدون فاتورة (${report.leakages.length})`}
          subtitle="استرد الإيرادات المهدرة وحوّلها لفواتير معتمدة بضغطة زر واحدة"
          className="xl:col-span-7"
        >
          {report.leakages.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">
                ممتاز! تم إغلاق جميع ثغرات التسرب المالي بنسبة 100%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                جميع خدمات المعمل والأشعة والعمليات والطوارئ والصيدلية مربوطة بفواتير فعّالة.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {report.leakages.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="rose">{item.category}</Badge>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {item.patientName} ({item.mrn})
                      </p>
                    </div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {item.serviceName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.reasonAr}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="font-mono text-sm font-black text-rose-700 dark:text-rose-300">
                      +{item.amount.toLocaleString("en-US")} {currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRecoverSingle(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-l from-[#14b8a6] to-[#0f766e] hover:opacity-95 text-white text-[11px] font-extrabold shadow-xs transition cursor-pointer"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>استرداد للفاتورة</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Right: Pre-Submission Insurance Claim Rejection Shield */}
        <Card
          title={`درع مراجعة مطالبات التأمين قبل الإرسال (${report.claimAudits.length})`}
          subtitle="فحص تلقائي لأكواد ICD-10 والموافقات المسبقة لتقليل مرفوضات شركات التأمين"
          className="xl:col-span-5"
        >
          {report.claimAudits.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              لا توجد مطالبات تأمين نشطة للفحص حالياً.
            </p>
          ) : (
            <div className="space-y-3">
              {report.claimAudits.map((audit: InsuranceClaimAudit) => {
                const isVerified = verifiedClaimIds.includes(audit.invoice.id);
                const effectiveStatus = isVerified ? "clean" : audit.status;
                const effectiveScore = isVerified ? 100 : audit.readinessScore;

                return (
                  <div
                    key={audit.invoice.id}
                    className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                      effectiveStatus === "high_rejection"
                        ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"
                        : effectiveStatus === "at_risk"
                          ? "bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                          : "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-teal-700 dark:text-teal-400">
                            {audit.invoice.invoiceNumber}
                          </span>
                          <Badge
                            variant={
                              effectiveStatus === "high_rejection"
                                ? "rose"
                                : effectiveStatus === "at_risk"
                                  ? "amber"
                                  : "emerald"
                            }
                          >
                            جاهزية {effectiveScore}%
                          </Badge>
                        </div>
                        <p className="text-xs font-black text-slate-900 dark:text-white mt-1 truncate">
                          {audit.patientName} — {audit.companyName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          حصة التأمين: {audit.invoice.insuranceCovered.toLocaleString("en-US")} {currency}
                          {audit.icd10Code ? ` • ICD-10: ${audit.icd10Code}` : ""}
                        </p>
                      </div>
                    </div>

                    {!isVerified && audit.issues.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        {audit.issues.map((iss) => (
                          <div
                            key={iss.id}
                            className="p-2 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700 text-[11px]"
                          >
                            <p className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                              {iss.severity === "critical" ? (
                                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              ) : (
                                <FileWarning className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              )}
                              {iss.titleAr}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 mt-0.5">{iss.fixAr}</p>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => toggleVerifyClaim(audit.invoice.id)}
                          className="w-full mt-1 py-1.5 rounded-full bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-extrabold transition cursor-pointer"
                        >
                          تأكيد استيفاء المرفقات وجاهزية الإرسال ✓
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        المطالبة مستوفية لجميع شروط شركة التأمين وجاهزة للإرسال بدون رفض.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
