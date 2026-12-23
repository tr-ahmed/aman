"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  Building2,
  CheckCircle2,
  DollarSign,
  FlaskConical,
  History,
  Moon,
  Plus,
  ScanLine,
  Server,
  Shield,
  Sliders,
  Sun,
  Trash2,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import { AdvancedFeaturesControlPanel } from "@/components/settings/AdvancedFeaturesControlPanel";
import { ROLE_HOME_ROUTE, ROLE_LABELS } from "@/data/catalogs";
import { API_CONFIG } from "@/services/httpClient";
import type { DepartmentType, HospitalSettings, RadiologyServiceItem, UserRole, WardType } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

const RBAC_MATRIX: { role: UserRole; modules: string[] }[] = [
  { role: "admin", modules: ["جميع أقسام النظام", "التقارير المالية", "الإعدادات والصلاحيات", "سجل التدقيق"] },
  { role: "reception", modules: ["الاستقبال والحجز", "سجل المرضى MPI", "شاشة الدور TV", "إيصالات الكشف"] },
  { role: "nurse", modules: ["التمريض والفرز Vitals", "الأقسام الداخلية MAR", "العناية المركزة ICU"] },
  { role: "doctor", modules: ["العيادات والملف الطبي EMR", "الروشتة الإلكترونية", "مخطط الأسنان", "طلبات المعمل والأشعة"] },
  { role: "emergency", modules: ["قسم الطوارئ ER", "الفرز الحرج ESI", "تحويل للداخلي والعناية"] },
  { role: "lab", modules: ["المعمل المركزي LIS", "سحب العينات والباركود", "اعتماد وطباعة النتائج"] },
  { role: "radiology", modules: ["الأشعة التشخيصية RIS", "عارض الصور PACS", "كتابة تقارير الأشعة"] },
  { role: "pharmacy", modules: ["صرف الروشتات الإلكترونية", "جرد المخزن الدوائي", "تنبيهات النواقص والصلاحية"] },
  { role: "cashier", modules: ["الخزنة والفواتير", "مطالبات التأمين", "تقرير نسب الأطباء"] },
  { role: "hr", modules: ["دليل الكادر الطبي", "جداول العيادات والورديات", "الحضور والرواتب"] },
];

export default function SettingsPage() {
  const {
    state,
    rbacStrictMode,
    toggleRbacStrictMode,
    switchUserByRole,
    updateHospitalSettings,
    addDepartment,
    deleteDepartment,
    toggleDepartmentActive,
    updateDepartmentFee,
    addLabService,
    updateLabServicePrice,
    addRadiologyService,
    updateRadiologyServicePrice,
    updateBedDailyRate,
    addBed,
    deleteBed,
  } = useHis();
  const { theme, setTheme } = useTheme();
  const { enabledCount, totalCount } = useFeatureFlags();
  const router = useRouter();

  const [tab, setTab] = useState<"features" | "branding" | "departments" | "pricing" | "rbac" | "audit">("features");
  const [draftSettings, setDraftSettings] = useState<{
    base: HospitalSettings;
    form: HospitalSettings;
  } | null>(null);
  const form =
    draftSettings && draftSettings.base === state.settings ? draftSettings.form : state.settings;
  const setForm = (next: HospitalSettings) =>
    setDraftSettings({ base: state.settings, form: next });

  const [auditFilter, setAuditFilter] = useState("all");
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [addLabOpen, setAddLabOpen] = useState(false);
  const [addRadOpen, setAddRadOpen] = useState(false);
  const [addBedOpen, setAddBedOpen] = useState(false);
  const [priceSubTab, setPriceSubTab] = useState<"lab" | "rad" | "beds">("lab");

  const [bedForm, setBedForm] = useState({
    bedNumber: "",
    roomNumber: "",
    wardName: "الجناح الداخلي العام",
    wardType: "general" as WardType,
    floor: "الدور الثالث",
    dailyRate: 950,
  });

  const [deptForm, setDeptForm] = useState({
    code: "",
    nameAr: "",
    nameEn: "",
    type: "clinic" as DepartmentType,
    floor: "الدور الثاني",
    roomRange: "211 - 212",
    headDoctorName: "",
    defaultFee: 350,
  });

  const [labForm, setLabForm] = useState({
    code: "",
    name: "",
    category: "Chemistry",
    unit: "mg/dL",
    referenceRange: "0 - 100",
    price: 150,
  });

  const [radForm, setRadForm] = useState({
    modality: "X-Ray" as RadiologyServiceItem["modality"],
    bodyPart: "",
    studyName: "",
    price: 350,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateHospitalSettings(form);
    setDraftSettings(null);
  };

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.nameAr.trim()) return;
    addDepartment({
      ...deptForm,
      code: deptForm.code.trim().toUpperCase() || `D${state.departments.length + 1}`,
      isActive: true,
    });
    setAddDeptOpen(false);
    setDeptForm({
      code: "",
      nameAr: "",
      nameEn: "",
      type: "clinic",
      floor: "الدور الثاني",
      roomRange: "211 - 212",
      headDoctorName: "",
      defaultFee: 350,
    });
  };

  const handleAddLab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labForm.name.trim()) return;
    addLabService({
      ...labForm,
      code: labForm.code.trim().toUpperCase() || `TST-${state.labCatalog.length + 1}`,
      price: Number(labForm.price) || 100,
    });
    setAddLabOpen(false);
    setLabForm({ code: "", name: "", category: "Chemistry", unit: "mg/dL", referenceRange: "0 - 100", price: 150 });
  };

  const handleAddRad = (e: React.FormEvent) => {
    e.preventDefault();
    if (!radForm.studyName.trim()) return;
    addRadiologyService({
      ...radForm,
      bodyPart: radForm.bodyPart.trim() || "General",
      price: Number(radForm.price) || 300,
    });
    setAddRadOpen(false);
    setRadForm({ modality: "X-Ray", bodyPart: "", studyName: "", price: 350 });
  };

  const handleAddBed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedForm.bedNumber.trim()) return;
    addBed({
      bedNumber: bedForm.bedNumber.trim().toUpperCase(),
      roomNumber: bedForm.roomNumber.trim() || bedForm.bedNumber.trim(),
      wardName: bedForm.wardName.trim() || "الجناح الداخلي",
      wardType: bedForm.wardType,
      floor: bedForm.floor.trim() || "الدور الثالث",
      dailyRate: Number(bedForm.dailyRate) || 800,
    });
    setAddBedOpen(false);
    setBedForm({
      bedNumber: "",
      roomNumber: "",
      wardName: "الجناح الداخلي العام",
      wardType: "general",
      floor: "الدور الثالث",
      dailyRate: 950,
    });
  };

  const auditModules = Array.from(new Set(state.auditLogs.map((l) => l.module)));
  const visibleLogs = state.auditLogs.filter((l) =>
    auditFilter === "all" ? true : l.module === auditFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="إعدادات المستشفى وقائمة الأسعار والصلاحيات (Settings & Pricing)"
        subtitle="تخصيص الهوية والعملة، إدارة أسعار جميع الخدمات (عيادات، معمل، أشعة، أسرة)، الصلاحيات، وسجل التدقيق"
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "features", label: `المزايا المتقدمة (${enabledCount}/${totalCount})`, icon: Sliders },
          { id: "branding", label: "هوية المستشفى والمظهر", icon: Building2 },
          { id: "departments", label: `الأقسام وتسعير العيادات (${state.departments.length})`, icon: Server },
          {
            id: "pricing",
            label: `قائمة الأسعار والخدمات (${state.labCatalog.length + state.radiologyCatalog.length + state.beds.length})`,
            icon: DollarSign,
          },
          { id: "rbac", label: "صلاحيات الأدوار (RBAC)", icon: Shield },
          { id: "audit", label: `سجل التدقيق (${state.auditLogs.length})`, icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
                tab === t.id
                  ? "bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] text-white shadow-md shadow-teal-600/25"
                  : "bg-white dark:bg-slate-900 ring-1 ring-teal-100/90 dark:ring-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50/50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: ADVANCED SMART MODULES CONTROL CENTER */}
      {tab === "features" && <AdvancedFeaturesControlPanel />}

      {/* TAB 1: BRANDING + THEME + .NET API CONNECTION STATUS */}
      {tab === "branding" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card
            title="بيانات وهوية المستشفى (تظهر تلقائياً على الروشتات والفواتير)"
            subtitle="الشعار والهوية الرسمية لمستشفى أمان الحياة مرتبطة بكل المطبوعات والروشتات والتقارير"
            className="lg:col-span-8"
          >
            <div className="mb-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-4">
              <HospitalLogo variant="full" className="w-32 h-26" />
              <div className="min-w-0 flex-1">
                <Badge variant="teal">الشعار الرسمي المعتمد</Badge>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                  {form.nameAr}
                </h3>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{form.nameEn}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{form.address}</p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>اسم المستشفى / المركز الطبي (بالعربية)</label>
                  <input
                    value={form.nameAr}
                    onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hospital Name (English)</label>
                  <input
                    value={form.nameEn}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    className={inputCls}
                    dir="ltr"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>العنوان</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>الخط الساخن</label>
                  <input
                    value={form.hotline}
                    onChange={(e) => setForm({ ...form, hotline: e.target.value })}
                    className={inputCls}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelCls}>الهاتف الأرضي</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={inputCls}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelCls}>رقم ترخيص وزارة الصحة</label>
                  <input
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    className={inputCls}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelCls}>رقم التسجيل الضريبي</label>
                  <input
                    value={form.taxNumber}
                    onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                    className={inputCls}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelCls}>العملة المستخدمة في كل الفواتير</label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className={inputCls}
                  >
                    <option value="ج.م">جنيه مصري (ج.م)</option>
                    <option value="ر.س">ريال سعودي (ر.س)</option>
                    <option value="د.إ">درهم إماراتي (د.إ)</option>
                    <option value="د.ك">دينار كويتي (د.ك)</option>
                    <option value="USD">دولار أمريكي (USD)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className={btnPrimary}>
                  <CheckCircle2 className="w-4 h-4" />
                  حفظ وتحديث الهوية والعملة فوراً
                </button>
              </div>
            </form>
          </Card>

          <div className="lg:col-span-4 space-y-5">
            <Card title="مظهر الواجهة (المود الفاتح والليلي)" subtitle="يُحفظ تلقائياً في المتصفح">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`p-3.5 rounded-xl border-2 flex flex-col items-center gap-2 transition cursor-pointer ${
                    theme === "light"
                      ? "border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Sun className="w-5 h-5 text-amber-500" />
                  <span className="text-xs font-extrabold">المود الفاتح</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`p-3.5 rounded-xl border-2 flex flex-col items-center gap-2 transition cursor-pointer ${
                    theme === "dark"
                      ? "border-teal-500 bg-teal-950/60 text-teal-300"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Moon className="w-5 h-5 text-sky-400" />
                  <span className="text-xs font-extrabold">المود الليلي</span>
                </button>
              </div>
            </Card>

            <Card
              title="حالة الربط مع ASP.NET Core Web API"
              subtitle="إعدادات الاتصال بالباك إند"
            >
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="text-slate-500 dark:text-slate-400">وضع التشغيل الحالي:</p>
                  <Badge variant={API_CONFIG.useMock ? "amber" : "emerald"}>
                    {API_CONFIG.useMock ? "وضع الديمو التفاعلي (Local Mock)" : "متصل بـ .NET Web API"}
                  </Badge>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                  <p className="text-slate-500 dark:text-slate-400">API Base URL:</p>
                  <p className="font-mono font-bold text-teal-800 dark:text-teal-300 break-all" dir="ltr">
                    {API_CONFIG.baseUrl}
                  </p>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  الواجهة جاهزة بالكامل بعقود TypeScript DTOs وملف{" "}
                  <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">
                    src/services/hisApi.ts
                  </code>{" "}
                  لربطها مباشرة مع ASP.NET Core Controllers بمجرد تغيير{" "}
                  <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">
                    NEXT_PUBLIC_USE_MOCK=false
                  </code>
                  .
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: DEPARTMENTS WITH LIVE INLINE FEE EDITING */}
      {tab === "departments" && (
        <Card
          title="الأقسام والعيادات وتسعيرة الكشف الافتراضية"
          subtitle="تعديل سعر أي قسم يُحدّث تلقائياً الاستقبال وأطباء القسم والطوارئ والعمليات"
          noPadding
          action={
            <button type="button" onClick={() => setAddDeptOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              إضافة قسم / عيادة
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">الكود</th>
                  <th className="px-4 py-3">القسم / العيادة</th>
                  <th className="px-4 py-3">الدور والغرف</th>
                  <th className="px-4 py-3">رئيس القسم</th>
                  <th className="px-4 py-3">التسعيرة ({state.settings.currency})</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3 text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-teal-700 dark:text-teal-400">{d.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{d.nameAr}</p>
                      <p className="text-xs text-slate-400">{d.nameEn}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {d.floor} ({d.roomRange})
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700 dark:text-slate-200">{d.headDoctorName}</td>
                    <td className="px-4 py-3">
                      {d.type === "diagnostic" || d.type === "pharmacy" ? (
                        <span className="text-xs text-slate-400">حسب قائمة الخدمات</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            defaultValue={d.defaultFee}
                            onBlur={(e) => {
                              const next = Number(e.target.value);
                              if (Number.isFinite(next) && next !== d.defaultFee) {
                                updateDepartmentFee(d.id, next, true);
                              }
                            }}
                            className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                            dir="ltr"
                          />
                          <span className="text-xs text-slate-500">{state.settings.currency}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleDepartmentActive(d.id)}
                        className="cursor-pointer"
                      >
                        <Badge variant={d.isActive ? "emerald" : "slate"}>
                          {d.isActive ? "مفعّل" : "متوقف"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => deleteDepartment(d.id)}
                        title="حذف القسم"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 3: UNIFIED DYNAMIC PRICE LIST */}
      {tab === "pricing" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPriceSubTab("lab")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  priceSubTab === "lab"
                    ? "bg-teal-600 text-white"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                تحاليل المعمل ({state.labCatalog.length})
              </button>
              <button
                type="button"
                onClick={() => setPriceSubTab("rad")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  priceSubTab === "rad"
                    ? "bg-sky-600 text-white"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <ScanLine className="w-3.5 h-3.5" />
                فحوصات الأشعة ({state.radiologyCatalog.length})
              </button>
              <button
                type="button"
                onClick={() => setPriceSubTab("beds")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  priceSubTab === "beds"
                    ? "bg-indigo-600 text-white"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <BedDouble className="w-3.5 h-3.5" />
                الإقامة والأسرة ({state.beds.length})
              </button>
            </div>

            {priceSubTab === "lab" && (
              <button type="button" onClick={() => setAddLabOpen(true)} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                إضافة تحليل معملي جديد
              </button>
            )}
            {priceSubTab === "rad" && (
              <button type="button" onClick={() => setAddRadOpen(true)} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                إضافة فحص أشعة جديد
              </button>
            )}
          </div>

          {priceSubTab === "lab" && (
            <Card
              title="قائمة أسعار تحاليل المعمل المركزي (تُطبّق لحظياً في العيادات والطوارئ والمعمل والخزنة)"
              noPadding
            >
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">الكود</th>
                      <th className="px-4 py-3">اسم التحليل</th>
                      <th className="px-4 py-3">التصنيف والمدى المرجعي</th>
                      <th className="px-4 py-3">السعر ({state.settings.currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.labCatalog.map((t) => (
                      <tr key={t.code} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">{t.code}</td>
                        <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100" dir="ltr">{t.name}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                          {t.category} • {t.referenceRange} {t.unit}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              defaultValue={t.price}
                              onBlur={(e) => {
                                const next = Number(e.target.value);
                                if (Number.isFinite(next) && next !== t.price) {
                                  updateLabServicePrice(t.code, next);
                                }
                              }}
                              className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                              dir="ltr"
                            />
                            <span className="text-xs text-slate-500">{state.settings.currency}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {priceSubTab === "rad" && (
            <Card
              title="قائمة أسعار فحوصات الأشعة التشخيصية (تُطبّق لحظياً في العيادات والأشعة والخزنة)"
              noPadding
            >
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">الجهاز</th>
                      <th className="px-4 py-3">اسم الفحص</th>
                      <th className="px-4 py-3">الجزء التشريحي</th>
                      <th className="px-4 py-3">السعر ({state.settings.currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.radiologyCatalog.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5"><Badge variant="sky">{r.modality}</Badge></td>
                        <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100" dir="ltr">{r.studyName}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400" dir="ltr">{r.bodyPart}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              defaultValue={r.price}
                              onBlur={(e) => {
                                const next = Number(e.target.value);
                                if (Number.isFinite(next) && next !== r.price) {
                                  updateRadiologyServicePrice(r.id, next);
                                }
                              }}
                              className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                              dir="ltr"
                            />
                            <span className="text-xs text-slate-500">{state.settings.currency}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {priceSubTab === "beds" && (
            <Card
              title="إدارة وتسعيرة الأسرة والغرف والعناية (إضافة / تعديل سعر / حذف)"
              noPadding
              action={
                <button type="button" onClick={() => setAddBedOpen(true)} className={btnPrimary}>
                  <Plus className="w-4 h-4" />
                  إضافة سرير جديد
                </button>
              }
            >
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">رقم السرير</th>
                      <th className="px-4 py-3">الجناح والدور</th>
                      <th className="px-4 py-3">النوع</th>
                      <th className="px-4 py-3">التكلفة اليومية ({state.settings.currency}/يوم)</th>
                      <th className="px-4 py-3 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.beds.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5 font-mono font-bold text-teal-700 dark:text-teal-400">{b.bedNumber}</td>
                        <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                          {b.wardName} <span className="text-xs font-normal text-slate-400">({b.floor})</span>
                        </td>
                        <td className="px-4 py-2.5"><Badge variant="indigo">{b.wardType.toUpperCase()}</Badge></td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              defaultValue={b.dailyRate}
                              onBlur={(e) => {
                                const next = Number(e.target.value);
                                if (Number.isFinite(next) && next !== b.dailyRate) {
                                  updateBedDailyRate(b.id, next);
                                }
                              }}
                              className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
                              dir="ltr"
                            />
                            <span className="text-xs text-slate-500">{state.settings.currency}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => deleteBed(b.id)}
                            disabled={b.status === "occupied"}
                            title={b.status === "occupied" ? "السرير مشغول بمريض حالياً" : "حذف السرير"}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 4: RBAC MATRIX */}
      {tab === "rbac" && (
        <Card
          title="مصفوفة الصلاحيات حسب الدور الوظيفي (Role-Based Access Control)"
          subtitle="جرّب أي دور فوراً لترى القائمة الجانبية ولوحة العمل المخصصة لصلاحياته"
          action={
            <button type="button" onClick={toggleRbacStrictMode} className={btnSecondary}>
              <Shield className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              {rbacStrictMode ? "تقييد الصلاحيات: مفعّل ✓" : "تقييد الصلاحيات: مفتوح (ديمو)"}
            </button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {RBAC_MATRIX.map((item) => (
              <div
                key={item.role}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {ROLE_LABELS[item.role]}
                    </p>
                    <Badge variant="teal">{item.role.toUpperCase()}</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      switchUserByRole(item.role);
                      router.push(ROLE_HOME_ROUTE[item.role]);
                    }}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition cursor-pointer"
                  >
                    تجربة الدور
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {item.modules.map((m) => (
                    <span
                      key={m}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      ✓ {m}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 5: AUDIT TRAIL */}
      {tab === "audit" && (
        <Card
          title={`سجل التدقيق والعمليات الحية (${visibleLogs.length})`}
          noPadding
          action={
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="all">جميع الأقسام</option>
              {auditModules.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">التوقيت</th>
                  <th className="px-4 py-3">المستخدم</th>
                  <th className="px-4 py-3">القسم</th>
                  <th className="px-4 py-3">الإجراء</th>
                  <th className="px-4 py-3">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {log.timestamp}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                      {log.userName}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="slate">{log.module}</Badge>
                    </td>
                    <td className="px-4 py-2.5 font-bold text-teal-800 dark:text-teal-400">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Department Modal */}
      <Modal open={addDeptOpen} onClose={() => setAddDeptOpen(false)} title="إضافة قسم أو عيادة جديدة">
        <form onSubmit={handleAddDept} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>اسم القسم (بالعربية) *</label>
              <input
                required
                value={deptForm.nameAr}
                onChange={(e) => setDeptForm({ ...deptForm, nameAr: e.target.value })}
                placeholder="مثال: عيادة الجلدية والليزر"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Department Name (English)</label>
              <input
                value={deptForm.nameEn}
                onChange={(e) => setDeptForm({ ...deptForm, nameEn: e.target.value })}
                placeholder="Dermatology"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>الكود</label>
              <input
                value={deptForm.code}
                onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                placeholder="DR"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>النوع</label>
              <select
                value={deptForm.type}
                onChange={(e) => setDeptForm({ ...deptForm, type: e.target.value as DepartmentType })}
                className={inputCls}
              >
                <option value="clinic">عيادة خارجية (Clinic)</option>
                <option value="diagnostic">قسم تشخيصي (Diagnostic)</option>
                <option value="inpatient">قسم داخلي (Inpatient)</option>
                <option value="emergency">طوارئ (Emergency)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الدور</label>
              <input
                value={deptForm.floor}
                onChange={(e) => setDeptForm({ ...deptForm, floor: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>رئيس القسم</label>
              <input
                value={deptForm.headDoctorName}
                onChange={(e) => setDeptForm({ ...deptForm, headDoctorName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>سعر الكشف الافتراضي ({state.settings.currency})</label>
              <input
                type="number"
                value={deptForm.defaultFee}
                onChange={(e) => setDeptForm({ ...deptForm, defaultFee: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddDeptOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ القسم</button>
          </div>
        </form>
      </Modal>

      {/* Add Lab Service Modal */}
      <Modal open={addLabOpen} onClose={() => setAddLabOpen(false)} title="إضافة تحليل معملي جديد لقائمة الأسعار">
        <form onSubmit={handleAddLab} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" dir="ltr">
            <div>
              <label className={labelCls}>Test Code</label>
              <input value={labForm.code} onChange={(e) => setLabForm({ ...labForm, code: e.target.value })} placeholder="VIT-D" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Test Name *</label>
              <input required value={labForm.name} onChange={(e) => setLabForm({ ...labForm, name: e.target.value })} placeholder="Vitamin D (25-OH)" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <input value={labForm.category} onChange={(e) => setLabForm({ ...labForm, category: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Unit</label>
              <input value={labForm.unit} onChange={(e) => setLabForm({ ...labForm, unit: e.target.value })} placeholder="ng/mL" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Reference Range</label>
              <input value={labForm.referenceRange} onChange={(e) => setLabForm({ ...labForm, referenceRange: e.target.value })} placeholder="30 - 100" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Price ({state.settings.currency})</label>
              <input type="number" min={0} value={labForm.price} onChange={(e) => setLabForm({ ...labForm, price: Number(e.target.value) })} className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddLabOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ وإضافة للكتالوج</button>
          </div>
        </form>
      </Modal>

      {/* Add Radiology Service Modal */}
      <Modal open={addRadOpen} onClose={() => setAddRadOpen(false)} title="إضافة فحص أشعة جديد لقائمة الأسعار">
        <form onSubmit={handleAddRad} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" dir="ltr">
            <div>
              <label className={labelCls}>Modality</label>
              <select
                value={radForm.modality}
                onChange={(e) => setRadForm({ ...radForm, modality: e.target.value as RadiologyServiceItem["modality"] })}
                className={inputCls}
              >
                {["X-Ray", "CT", "MRI", "Ultrasound", "Echo"].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Body Part</label>
              <input value={radForm.bodyPart} onChange={(e) => setRadForm({ ...radForm, bodyPart: e.target.value })} placeholder="Shoulder / Abdomen" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Study Name *</label>
              <input required value={radForm.studyName} onChange={(e) => setRadForm({ ...radForm, studyName: e.target.value })} placeholder="MRI Left Shoulder Joint" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Price ({state.settings.currency})</label>
              <input type="number" min={0} value={radForm.price} onChange={(e) => setRadForm({ ...radForm, price: Number(e.target.value) })} className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddRadOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ وإضافة للكتالوج</button>
          </div>
        </form>
      </Modal>

      {/* Add Bed Modal */}
      <Modal open={addBedOpen} onClose={() => setAddBedOpen(false)} title="إضافة سرير جديد لخريطة المستشفى">
        <form onSubmit={handleAddBed} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>رقم / كود السرير *</label>
              <input
                required
                value={bedForm.bedNumber}
                onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value })}
                placeholder="مثال: G-305 أو VIP-402"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>رقم الغرفة</label>
              <input
                value={bedForm.roomNumber}
                onChange={(e) => setBedForm({ ...bedForm, roomNumber: e.target.value })}
                placeholder="305"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>اسم الجناح / القسم</label>
              <input
                value={bedForm.wardName}
                onChange={(e) => setBedForm({ ...bedForm, wardName: e.target.value })}
                placeholder="الجناح الداخلي العام"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>نوع الجناح</label>
              <select
                value={bedForm.wardType}
                onChange={(e) => setBedForm({ ...bedForm, wardType: e.target.value as WardType })}
                className={inputCls}
              >
                <option value="general">داخلي عام (General)</option>
                <option value="private">غرفة خاصة (Private)</option>
                <option value="vip">جناح VIP</option>
                <option value="icu">العناية المركزة (ICU)</option>
                <option value="nicu">حضّانات الأطفال (NICU)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الدور</label>
              <input
                value={bedForm.floor}
                onChange={(e) => setBedForm({ ...bedForm, floor: e.target.value })}
                placeholder="الدور الثالث"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>التكلفة اليومية ({state.settings.currency}/يوم)</label>
              <input
                type="number"
                min={0}
                value={bedForm.dailyRate}
                onChange={(e) => setBedForm({ ...bedForm, dailyRate: Number(e.target.value) })}
                className={inputCls}
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddBedOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              حفظ وإضافة السرير
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
