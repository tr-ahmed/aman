"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Command, Moon, Search, Sun, User, X } from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { canRoleAccessRoute } from "@/data/catalogs";

const MODULE_ITEMS = [
  { label: "لوحة التحكم التنفيذية", keywords: "dashboard home رئيسية", href: "/" },
  { label: "الاستقبال والحجز والطابور", keywords: "reception booking appointment حجز مريض", href: "/reception" },
  { label: "شاشة نداء الدور التلفزيونية TV", keywords: "queue tv display نداء طابور", href: "/queue-display" },
  { label: "سجل المرضى الموحد (MPI)", keywords: "patients mpi ملف مريض", href: "/patients" },
  { label: "التمريض والفرز والعلامات الحيوية", keywords: "triage vitals nurse news2 فرز ضغط حرارة", href: "/triage" },
  { label: "العيادات والملف الطبي والروشتة والأسنان", keywords: "clinics emr doctor rx dental عيادة طبيب روشتة اسنان", href: "/clinics" },
  { label: "قسم الطوارئ (ER)", keywords: "emergency er esi طوارئ", href: "/emergency" },
  { label: "الأقسام الداخلية وإدارة الأسرّة (IPD)", keywords: "inpatient beds mar diet داخلي سرير", href: "/inpatient" },
  { label: "العناية المركزة والحضّانات (ICU)", keywords: "icu nicu ecg عناية مركزة", href: "/icu" },
  { label: "غرف العمليات والجراحة (OR)", keywords: "surgery or who عمليات جراحة", href: "/surgery" },
  { label: "المعمل المركزي (LIS)", keywords: "lab laboratory lis تحاليل معمل", href: "/laboratory" },
  { label: "الأشعة التشخيصية (RIS / PACS)", keywords: "radiology ris pacs xray mri ct اشعة", href: "/radiology" },
  { label: "بنك الدم المركزي", keywords: "blood bank crossmatch دم فصيلة", href: "/blood-bank" },
  { label: "الصيدلية الإكلينيكية", keywords: "pharmacy drugs rx صيدلية ادوية", href: "/pharmacy" },
  { label: "المخازن الطبية والمشتريات", keywords: "inventory supplies po مخازن مستلزمات", href: "/inventory" },
  { label: "العلاج الطبيعي والتأهيل", keywords: "physiotherapy rehab علاج طبيعي", href: "/physiotherapy" },
  { label: "الخزنة والفواتير والتأمين ونسب الأطباء وZ-Report", keywords: "billing cashier invoice insurance zreport خزنة فاتورة تأمين", href: "/billing" },
  { label: "الأجهزة الطبية والتعقيم المركزي (CSSD)", keywords: "assets biomedical cssd اجهزة تعقيم صيانة", href: "/assets" },
  { label: "الموارد البشرية والورديات (HR)", keywords: "hr staff roster موظفين اطباء", href: "/hr" },
  { label: "مركز التقارير والتحليلات (BI)", keywords: "reports analytics excel تقارير", href: "/reports" },
  { label: "الإعدادات والصلاحيات وسجل التدقيق", keywords: "settings rbac audit اعدادات", href: "/settings" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, rbacStrictMode } = useHis();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: {
      id: string;
      group: string;
      title: string;
      subtitle: string;
      action: () => void;
    }[] = [];

    // Modules
    MODULE_ITEMS.filter(
      (m) => !rbacStrictMode || canRoleAccessRoute(state.currentUser.role, m.href)
    )
      .filter((m) => !q || m.label.toLowerCase().includes(q) || m.keywords.toLowerCase().includes(q))
      .slice(0, 6)
      .forEach((m) =>
        list.push({
          id: `mod-${m.href}`,
          group: "الأقسام والشاشات",
          title: m.label,
          subtitle: m.href,
          action: () => router.push(m.href),
        })
      );

    // Patients
    if (!rbacStrictMode || canRoleAccessRoute(state.currentUser.role, "/patients")) {
      state.patients
        .filter(
          (p) =>
            !q ||
            p.fullName.toLowerCase().includes(q) ||
            (p.fullNameEn?.toLowerCase().includes(q) ?? false) ||
            p.phone.includes(q) ||
            p.mrn.toLowerCase().includes(q) ||
            p.nationalId.includes(q)
        )
        .slice(0, 5)
        .forEach((p) =>
          list.push({
            id: `pat-${p.id}`,
            group: "المرضى (ملف 360°)",
            title: p.fullName,
            subtitle: `${p.mrn} • ${p.phone}`,
            action: () => router.push(`/patients?selected=${p.id}`),
          })
        );
    }

    // Quick theme toggle
    if (!q || "ليلي فاتح theme dark light".includes(q)) {
      list.push({
        id: "act-theme",
        group: "إجراءات سريعة",
        title: isDark ? "التبديل إلى الوضع الفاتح (Light Mode)" : "التبديل إلى الوضع الليلي (Dark Mode)",
        subtitle: "تغيير مظهر النظام فوراً",
        action: toggleTheme,
      });
    }

    return list;
  }, [query, rbacStrictMode, state.currentUser.role, state.patients, isDark, router, toggleTheme]);

  if (!open) return null;

  const safeIdx = Math.min(activeIdx, Math.max(0, results.length - 1));

  const runItem = (idx: number) => {
    const item = results[idx];
    if (!item) return;
    item.action();
    setQuery("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => (results.length ? (i + 1) % results.length : 0));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
              }
              if (e.key === "Enter") {
                e.preventDefault();
                runItem(safeIdx);
              }
            }}
            placeholder="انتقال سريع لأي قسم أو بحث فوري عن مريض بالاسم / الموبايل / MRN..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto py-2">
          {results.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">لا توجد نتائج مطابقة.</p>
          ) : (
            results.map((item, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => runItem(idx)}
                  className={`w-full px-4 py-2.5 text-right flex items-center justify-between gap-3 transition cursor-pointer ${
                    active
                      ? "bg-teal-50 dark:bg-teal-950/60 text-teal-950 dark:text-teal-100"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.id.startsWith("pat-") ? (
                      <User className="w-4 h-4 text-teal-600 shrink-0" />
                    ) : item.id === "act-theme" ? (
                      isDark ? (
                        <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-500 shrink-0" />
                      )
                    ) : (
                      <Command className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      {item.group}
                    </span>
                    {active && <ArrowLeft className="w-3.5 h-3.5 text-teal-600" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between text-[11px] text-slate-400">
          <span>↑↓ للتنقل • Enter للفتح • Esc للإغلاق</span>
          <span className="font-mono font-bold text-teal-600 dark:text-teal-400">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
