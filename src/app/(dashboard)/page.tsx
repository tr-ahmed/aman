"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  HeartPulse,
  MonitorPlay,
  Package,
  Pill,
  ScanLine,
  Scissors,
  ShieldCheck,
  Siren,
  Stethoscope,
  UserCheck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { ROLE_HOME_ROUTE, ROLE_LABELS } from "@/data/catalogs";
import { Badge, Card, PageHeader, StatCard, btnPrimary, btnSecondary } from "@/components/ui/UiKit";

const STATUS_META: Record<
  string,
  { label: string; variant: "sky" | "amber" | "teal" | "emerald" | "slate" }
> = {
  booked: { label: "محجوز", variant: "slate" },
  arrived: { label: "بانتظار الفرز", variant: "amber" },
  triaged: { label: "جاهز للطبيب", variant: "teal" },
  in_consultation: { label: "داخل العيادة", variant: "sky" },
  completed: { label: "تم الكشف", variant: "emerald" },
  cancelled: { label: "ملغي", variant: "slate" },
};

export default function RoleAwareDashboardPage() {
  const { state } = useHis();
  const { isDark } = useTheme();
  const role = state.currentUser.role;

  const gridStroke = isDark ? "#1e293b" : "#e2e8f0";
  const tickColor = isDark ? "#94a3b8" : "#475569";
  const tooltipStyle = {
    borderRadius: "12px",
    border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}`,
    backgroundColor: isDark ? "#0f172a" : "#ffffff",
    color: isDark ? "#f1f5f9" : "#0f172a",
    fontSize: "12px",
  };

  // Shared live metrics
  const totalBeds = state.beds.length;
  const occupiedBeds = state.beds.filter((b) => b.status === "occupied").length;
  const occupancyRate = Math.round((occupiedBeds / Math.max(1, totalBeds)) * 100);
  const totalRevenue = state.invoices.reduce((sum, i) => sum + i.subtotal, 0);
  const collectedRevenue = state.invoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const activeErCases = state.emergencyCases.filter(
    (e) => e.status !== "discharged" && e.status !== "admitted"
  );
  const pendingLabOrders = state.labOrders.filter((l) => l.status !== "completed");
  const pendingRadOrders = state.radiologyOrders.filter((r) => r.status !== "reported");
  const pendingRx = state.dispenseOrders.filter((d) => d.status === "pending");
  const lowStockDrugs = state.drugs.filter((d) => d.stockQty <= d.reorderLevel);
  const unpaidInvoices = state.invoices.filter((i) => i.status !== "paid");
  const waitingTriage = state.appointments.filter((a) => a.status === "arrived" || a.status === "booked");
  const readyForDoctor = state.appointments.filter(
    (a) => a.status === "triaged" || a.status === "in_consultation"
  );
  const activeAdmissions = state.admissions.filter((a) => a.status === "admitted");
  const pendingMarCount = activeAdmissions.reduce(
    (sum, adm) => sum + adm.marOrders.filter((m) => !m.administered).length,
    0
  );

  // =========================
  // TAILORED ROLE DASHBOARDS
  // =========================
  if (role !== "admin") {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`مرحباً، ${state.currentUser.name}`}
          subtitle={`لوحة عمل ${ROLE_LABELS[role]} — ${state.settings.nameAr} • جميع البيانات متصلة لحظياً`}
          actions={
            <>
              <Link href={ROLE_HOME_ROUTE[role]} className={btnPrimary}>
                فتح مساحة عمل {ROLE_LABELS[role]}
                <ArrowLeft className="w-4 h-4" />
              </Link>
              {role !== "hr" && (
                <Link href="/patients" className={btnSecondary}>
                  <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  سجل المرضى الموحد
                </Link>
              )}
            </>
          }
        />

        {/* RECEPTION ROLE DASHBOARD */}
        {role === "reception" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="حجوزات اليوم" value={state.appointments.length} icon={CalendarCheck} tone="teal" />
              <StatCard title="بانتظار التأكيد / الفرز" value={waitingTriage.length} icon={Activity} tone="amber" />
              <StatCard title="إجمالي المرضى (MPI)" value={state.patients.length} icon={Users} tone="sky" />
              <StatCard title="تعاقدات التأمين النشطة" value={state.insuranceCompanies.filter((i) => i.status === "active").length} icon={ShieldCheck} tone="emerald" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card
                title="طابور العيادات اليوم"
                className="lg:col-span-8"
                noPadding
                action={
                  <Link href="/reception" className="text-xs font-bold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                    إدارة الحجوزات <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                }
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3">الدور</th>
                        <th className="px-4 py-3">المريض</th>
                        <th className="px-4 py-3">العيادة</th>
                        <th className="px-4 py-3">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.appointments.slice(0, 6).map((apt) => {
                        const p = state.patients.find((x) => x.id === apt.patientId);
                        const d = state.departments.find((x) => x.id === apt.departmentId);
                        const st = STATUS_META[apt.status] ?? STATUS_META.booked;
                        return (
                          <tr key={apt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-mono font-extrabold text-teal-700 dark:text-teal-400">{apt.queueNumber}</td>
                            <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{p?.fullName}</td>
                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{d?.nameAr}</td>
                            <td className="px-4 py-3"><Badge variant={st.variant}>{st.label}</Badge></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
              <Card title="اختصارات الاستقبال السريعة" className="lg:col-span-4">
                <div className="space-y-2.5">
                  <Link href="/reception" className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-400 transition">
                    <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100"><CalendarCheck className="w-4 h-4 text-teal-600" /> تسجيل مريض وحجز دور</span>
                    <ArrowLeft className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link href="/queue-display" className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-400 transition">
                    <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100"><MonitorPlay className="w-4 h-4 text-sky-600" /> شاشة نداء الأدوار TV</span>
                    <ArrowLeft className="w-4 h-4 text-slate-400" />
                  </Link>
                  <Link href="/patients" className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-400 transition">
                    <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100"><Users className="w-4 h-4 text-emerald-600" /> سجل المرضى الموحد MPI</span>
                    <ArrowLeft className="w-4 h-4 text-slate-400" />
                  </Link>
                </div>
              </Card>
            </div>
          </>
        )}

        {/* NURSE ROLE DASHBOARD */}
        {role === "nurse" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="بانتظار الفرز والعلامات" value={waitingTriage.length} icon={Activity} tone="amber" />
              <StatCard title="مرضى منومون حالياً" value={activeAdmissions.length} icon={BedDouble} tone="teal" />
              <StatCard title="جرعات MAR متبقية اليوم" value={pendingMarCount} icon={Pill} tone="rose" />
              <StatCard title="حالات العناية المركزة ICU" value={activeAdmissions.filter((a) => a.icuMetrics).length} icon={HeartPulse} tone="sky" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card
                title={`قائمة انتظار الفرز (${waitingTriage.length})`}
                action={<Link href="/triage" className="text-xs font-bold text-teal-700 dark:text-teal-400">فتح محطة الفرز ←</Link>}
              >
                <div className="space-y-2">
                  {waitingTriage.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">لا يوجد مرضى بانتظار الفرز حالياً.</p>
                  ) : (
                    waitingTriage.map((apt) => {
                      const p = state.patients.find((x) => x.id === apt.patientId);
                      const d = state.departments.find((x) => x.id === apt.departmentId);
                      return (
                        <div key={apt.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{apt.queueNumber} — {p?.fullName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{d?.nameAr}</p>
                          </div>
                          <Link href="/triage" className="text-xs font-bold px-3 py-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700">قياس العلامات</Link>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
              <Card
                title="متابعة التمريض الداخلي (MAR & ICU)"
                action={<Link href="/inpatient" className="text-xs font-bold text-teal-700 dark:text-teal-400">الأقسام الداخلية ←</Link>}
              >
                <div className="space-y-2">
                  {activeAdmissions.map((adm) => {
                    const p = state.patients.find((x) => x.id === adm.patientId);
                    const bed = state.beds.find((b) => b.id === adm.bedId);
                    const due = adm.marOrders.filter((m) => !m.administered).length;
                    return (
                      <div key={adm.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{p?.fullName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">سرير {bed?.bedNumber} • {adm.diagnosis}</p>
                        </div>
                        <Badge variant={due > 0 ? "amber" : "emerald"}>{due > 0 ? `${due} جرعات متبقية` : "مكتمل"}</Badge>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </>
        )}

        {/* DOCTOR ROLE DASHBOARD */}
        {role === "doctor" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="مرضى جاهزون للكشف" value={readyForDoctor.length} icon={Stethoscope} tone="teal" />
              <StatCard title="كشوفات مكتملة" value={state.encounters.length} icon={CheckCircle2} tone="emerald" />
              <StatCard title="نتائج تحاليل معتمدة" value={state.labOrders.filter((l) => l.status === "completed").length} icon={FlaskConical} tone="sky" />
              <StatCard title="عمليات مجدولة" value={state.surgeries.length} icon={Scissors} tone="indigo" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card
                title="طابور العيادات الجاهز للطبيب"
                action={<Link href="/clinics" className="text-xs font-bold text-teal-700 dark:text-teal-400">بدء الكشف ←</Link>}
              >
                <div className="space-y-2">
                  {readyForDoctor.map((apt) => {
                    const p = state.patients.find((x) => x.id === apt.patientId);
                    const d = state.departments.find((x) => x.id === apt.departmentId);
                    return (
                      <Link key={apt.id} href="/clinics" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-teal-400 transition">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{apt.queueNumber} — {p?.fullName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{d?.nameAr} • {apt.notes || apt.visitType}</p>
                        </div>
                        <Badge variant={apt.status === "in_consultation" ? "sky" : "teal"}>
                          {apt.status === "in_consultation" ? "داخل العيادة" : "مفروز وجاهز"}
                        </Badge>
                      </Link>
                    );
                  })}
                </div>
              </Card>
              <Card
                title="آخر نتائج المعمل والأشعة"
                action={<Link href="/laboratory" className="text-xs font-bold text-teal-700 dark:text-teal-400">عرض المعمل ←</Link>}
              >
                <div className="space-y-2">
                  {state.labOrders.slice(0, 4).map((lab) => {
                    const p = state.patients.find((x) => x.id === lab.patientId);
                    return (
                      <div key={lab.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div>
                          <p className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">{lab.orderNumber}</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{p?.fullName}</p>
                        </div>
                        <Badge variant={lab.status === "completed" ? "emerald" : "amber"}>
                          {lab.status === "completed" ? "معتمد" : "قيد التنفيذ"}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </>
        )}

        {/* EMERGENCY ROLE DASHBOARD */}
        {role === "emergency" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="حالات الطوارئ النشطة" value={activeErCases.length} icon={Siren} tone="rose" />
              <StatCard title="حالات حرجة (ESI 1-2)" value={activeErCases.filter((e) => e.triageLevel <= 2).length} icon={AlertTriangle} tone="amber" />
              <StatCard title="أسرة عناية ICU متاحة" value={state.beds.filter((b) => (b.wardType === "icu" || b.wardType === "nicu") && b.status === "available").length} icon={HeartPulse} tone="emerald" />
              <StatCard title="طلبات معمل STAT" value={pendingLabOrders.filter((l) => l.priority === "stat").length} icon={FlaskConical} tone="sky" />
            </div>
            <Card title="الحالات الطارئة الحالية" action={<Link href="/emergency" className="text-xs font-bold text-teal-700 dark:text-teal-400">إدارة الطوارئ ←</Link>}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeErCases.map((er) => {
                  const p = state.patients.find((x) => x.id === er.patientId);
                  return (
                    <Link key={er.id} href="/emergency" className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 hover:border-rose-400 transition">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-extrabold text-rose-700 dark:text-rose-300">{er.erNumber} • ESI {er.triageLevel}</span>
                        <Badge variant="rose">{er.bedNumber}</Badge>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">{p?.fullName}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{er.chiefComplaint}</p>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </>
        )}

        {/* LAB ROLE DASHBOARD */}
        {role === "lab" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="طلبات بانتظار السحب" value={state.labOrders.filter((l) => l.status === "ordered").length} icon={FlaskConical} tone="amber" />
              <StatCard title="عينات قيد التحليل" value={state.labOrders.filter((l) => l.status === "in_progress" || l.status === "sample_collected").length} icon={Activity} tone="sky" />
              <StatCard title="طلبات STAT طارئة" value={pendingLabOrders.filter((l) => l.priority === "stat").length} icon={AlertTriangle} tone="rose" />
              <StatCard title="نتائج معتمدة اليوم" value={state.labOrders.filter((l) => l.status === "completed").length} icon={CheckCircle2} tone="emerald" />
            </div>
            <Card title="طلبات التحاليل المعلقة" action={<Link href="/laboratory" className="text-xs font-bold text-teal-700 dark:text-teal-400">فتح محطة المعمل ←</Link>}>
              <div className="space-y-2">
                {pendingLabOrders.map((ord) => {
                  const p = state.patients.find((x) => x.id === ord.patientId);
                  return (
                    <Link key={ord.id} href="/laboratory" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-teal-400 transition">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{ord.orderNumber} — {p?.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{ord.source} • {ord.tests.length} تحاليل • باركود {ord.barcode}</p>
                      </div>
                      <Badge variant={ord.priority === "stat" ? "rose" : "amber"}>{ord.priority.toUpperCase()}</Badge>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </>
        )}

        {/* RADIOLOGY ROLE DASHBOARD */}
        {role === "radiology" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="إجمالي فحوصات الأشعة" value={state.radiologyOrders.length} icon={ScanLine} tone="sky" />
              <StatCard title="بانتظار التصوير/التقرير" value={pendingRadOrders.length} icon={Activity} tone="amber" />
              <StatCard title="فحوصات STAT طارئة" value={pendingRadOrders.filter((r) => r.priority === "stat").length} icon={AlertTriangle} tone="rose" />
              <StatCard title="تقارير معتمدة" value={state.radiologyOrders.filter((r) => r.status === "reported").length} icon={CheckCircle2} tone="emerald" />
            </div>
            <Card title="قائمة فحوصات الأشعة المعلقة" action={<Link href="/radiology" className="text-xs font-bold text-teal-700 dark:text-teal-400">فتح RIS / PACS ←</Link>}>
              <div className="space-y-2">
                {pendingRadOrders.map((ord) => {
                  const p = state.patients.find((x) => x.id === ord.patientId);
                  return (
                    <Link key={ord.id} href="/radiology" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-sky-400 transition">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100" dir="ltr">{ord.modality} — {ord.studyName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{p?.fullName} • {ord.orderNumber}</p>
                      </div>
                      <Badge variant={ord.priority === "stat" ? "rose" : "amber"}>{ord.priority.toUpperCase()}</Badge>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </>
        )}

        {/* PHARMACY ROLE DASHBOARD */}
        {role === "pharmacy" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="روشتات بانتظار الصرف" value={pendingRx.length} icon={Pill} tone="teal" />
              <StatCard title="أصناف المخزن" value={state.drugs.length} icon={Package} tone="sky" />
              <StatCard title="نواقص المخزن" value={lowStockDrugs.length} icon={AlertTriangle} tone="rose" />
              <StatCard title="قيمة المخزون التقريبية" value={`${state.drugs.reduce((s, d) => s + d.stockQty * d.unitPrice, 0).toLocaleString("en-US")} ${state.settings.currency}`} icon={Wallet} tone="emerald" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card title="روشتات بانتظار الصرف" action={<Link href="/pharmacy" className="text-xs font-bold text-teal-700 dark:text-teal-400">صرف الروشتات ←</Link>}>
                <div className="space-y-2">
                  {pendingRx.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">تم صرف جميع الروشتات الواردة.</p>
                  ) : (
                    pendingRx.map((ord) => {
                      const p = state.patients.find((x) => x.id === ord.patientId);
                      return (
                        <Link key={ord.id} href="/pharmacy" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-teal-400 transition">
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{ord.rxNumber} — {p?.fullName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{ord.items.length} أدوية • {ord.totalAmount} {state.settings.currency}</p>
                          </div>
                          <Badge variant="amber">بانتظار الصرف</Badge>
                        </Link>
                      );
                    })
                  )}
                </div>
              </Card>
              <Card title="تنبيهات نواقص الأدوية" action={<Link href="/pharmacy" className="text-xs font-bold text-teal-700 dark:text-teal-400">توريد سريع ←</Link>}>
                <div className="space-y-2">
                  {lowStockDrugs.map((d) => (
                    <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100" dir="ltr">{d.brandName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">حد الطلب: {d.reorderLevel} عبوة</p>
                      </div>
                      <Badge variant="rose">متبقي {d.stockQty}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}

        {/* CASHIER ROLE DASHBOARD */}
        {role === "cashier" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="إجمالي الفواتير" value={`${totalRevenue.toLocaleString("en-US")} ${state.settings.currency}`} icon={CreditCard} tone="teal" />
              <StatCard title="المحصّل بالخزنة" value={`${collectedRevenue.toLocaleString("en-US")} ${state.settings.currency}`} icon={Wallet} tone="emerald" />
              <StatCard title="فواتير معلقة للتحصيل" value={unpaidInvoices.length} icon={AlertTriangle} tone="rose" />
              <StatCard title="حصة شركات التأمين" value={`${state.invoices.reduce((s, i) => s + i.insuranceCovered, 0).toLocaleString("en-US")} ${state.settings.currency}`} icon={ShieldCheck} tone="sky" />
            </div>
            <Card title="فواتير بانتظار التحصيل" action={<Link href="/billing" className="text-xs font-bold text-teal-700 dark:text-teal-400">فتح الخزنة ←</Link>}>
              <div className="space-y-2">
                {unpaidInvoices.map((inv) => {
                  const p = state.patients.find((x) => x.id === inv.patientId);
                  const rem = Math.max(0, inv.patientDue - inv.paidAmount);
                  return (
                    <Link key={inv.id} href="/billing" className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 transition">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{inv.invoiceNumber} — {p?.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{inv.departmentName}</p>
                      </div>
                      <Badge variant="rose">متبقي {rem.toLocaleString("en-US")} {state.settings.currency}</Badge>
                    </Link>
                  );
                })}
              </div>
            </Card>
          </>
        )}

        {/* HR ROLE DASHBOARD */}
        {role === "hr" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="إجمالي الكادر" value={state.staff.length} icon={Users} tone="teal" />
              <StatCard title="متواجدون بالوردية" value={state.staff.filter((s) => s.attendanceStatus === "present").length} icon={UserCheck} tone="emerald" />
              <StatCard title="في إجازة / راحة" value={state.staff.filter((s) => s.attendanceStatus !== "present").length} icon={UserCog} tone="amber" />
              <StatCard title="الرواتب الأساسية" value={`${state.staff.reduce((s, x) => s + x.monthlySalary, 0).toLocaleString("en-US")} ${state.settings.currency}`} icon={Wallet} tone="indigo" />
            </div>
            <Card title="ملخص حالة الحضور اليوم" action={<Link href="/hr" className="text-xs font-bold text-teal-700 dark:text-teal-400">إدارة الكادر والورديات ←</Link>}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {state.staff.slice(0, 8).map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{s.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{s.jobTitle} • {s.shift}</p>
                    </div>
                    <Badge variant={s.attendanceStatus === "present" ? "emerald" : s.attendanceStatus === "on_leave" ? "amber" : "slate"}>
                      {s.attendanceStatus === "present" ? "حاضر" : s.attendanceStatus === "on_leave" ? "إجازة" : "راحة"}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    );
  }

  // ======================================
  // EXECUTIVE ADMIN DASHBOARD (FULL VIEW)
  // ======================================
  const clinicStats = state.departments
    .filter((d) => d.type === "clinic")
    .map((d) => ({
      name: d.nameAr.replace("عيادة ", "").replace("مركز طب وجراحة ", ""),
      visits:
        state.appointments.filter((a) => a.departmentId === d.id).length +
        (d.code === "IM"
          ? 14
          : d.code === "PD"
            ? 11
            : d.code === "OR"
              ? 9
              : d.code === "CD"
                ? 8
                : d.code === "DN"
                  ? 10
                  : 7),
    }));

  const bedStatusData = [
    { name: "مشغول", value: occupiedBeds, color: "#0d9488" },
    { name: "متاح", value: state.beds.filter((b) => b.status === "available").length, color: "#10b981" },
    { name: "تعقيم", value: state.beds.filter((b) => b.status === "cleaning").length, color: "#f59e0b" },
    { name: "صيانة", value: state.beds.filter((b) => b.status === "maintenance").length, color: "#94a3b8" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`مرحباً، ${state.currentUser.name}`}
        subtitle={`لوحة القيادة التنفيذية الحية — ${state.settings.nameAr} • جميع الأقسام متصلة لحظياً`}
        actions={
          <>
            <Link href="/reception" className={btnPrimary}>
              <CalendarCheck className="w-4 h-4" />
              تسجيل مريض وحجز كشف
            </Link>
            <Link href="/clinics" className={btnSecondary}>
              <Stethoscope className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              شاشة الطبيب والروشتة
            </Link>
          </>
        }
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-5 gap-4">
        <StatCard
          title="حجوزات وكشوفات اليوم"
          value={state.appointments.length}
          subtitle={`${state.appointments.filter((a) => a.status === "completed").length} مكتمل • ${state.appointments.filter((a) => a.status === "triaged" || a.status === "arrived").length} بالانتظار`}
          icon={CalendarCheck}
          tone="teal"
          trend="+14% عن أمس"
        />
        <StatCard
          title="حالات الطوارئ النشطة"
          value={activeErCases.length}
          subtitle="فرز ESI ومراقبة فورية"
          icon={Siren}
          tone="rose"
        />
        <StatCard
          title="نسبة إشغال الأسرة"
          value={`${occupancyRate}%`}
          subtitle={`${occupiedBeds} مشغول من أصل ${totalBeds} سرير (داخلي + ICU)`}
          icon={BedDouble}
          tone="sky"
        />
        <StatCard
          title="طلبات المعمل والأشعة المعلقة"
          value={pendingLabOrders.length + pendingRadOrders.length}
          subtitle={`${pendingLabOrders.length} معمل • ${pendingRadOrders.length} أشعة`}
          icon={FlaskConical}
          tone="amber"
        />
        <StatCard
          title="إجمالي إيرادات الفواتير"
          value={`${totalRevenue.toLocaleString("en-US")} ${state.settings.currency}`}
          subtitle={`محصّل نقداً/فيزا: ${collectedRevenue.toLocaleString("en-US")} ${state.settings.currency}`}
          icon={CreditCard}
          tone="emerald"
        />
      </div>

      {/* Interactive Patient Journey Shortcut Bar */}
      <div className="bg-gradient-to-l from-teal-50 via-emerald-50/70 to-sky-50 dark:from-teal-950/90 dark:via-slate-900 dark:to-slate-900 rounded-2xl p-5 text-slate-900 dark:text-white shadow-xs border border-teal-200/80 dark:border-teal-800/60 transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
              مسار رحلة المريض الحي (End-to-End Demo Flow)
            </p>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
              جرّب الرحلة الكاملة أمام الإدارة: من الاستقبال وحتى الصيدلية والخزنة بدون ورق
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { href: "/reception", label: "1. الاستقبال", icon: CalendarCheck },
              { href: "/triage", label: "2. التمريض والفرز", icon: Activity },
              { href: "/clinics", label: "3. الطبيب والروشتة", icon: Stethoscope },
              { href: "/laboratory", label: "4. المعمل", icon: FlaskConical },
              { href: "/pharmacy", label: "5. الصيدلية", icon: Pill },
              { href: "/billing", label: "6. الخزنة", icon: CreditCard },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <Link
                  key={step.href}
                  href={step.href}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-teal-600 hover:text-white dark:bg-white/10 dark:hover:bg-white/20 border border-teal-200 dark:border-white/15 text-slate-800 dark:text-white text-xs font-bold shadow-2xs transition group"
                >
                  <Icon className="w-3.5 h-3.5 text-teal-600 group-hover:text-white dark:text-teal-300" />
                  {step.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          title="توزيع زيارات العيادات الخارجية حسب التخصص"
          subtitle="إجمالي الكشوفات والمتابعات المسجلة"
          className="lg:col-span-8"
        >
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clinicStats} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" interval={0} tick={{ fontSize: 11, fill: tickColor }} />
                <YAxis tick={{ fontSize: 12, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="visits" name="عدد الزيارات" fill="#14b8a6" radius={[8, 8, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="توزيع حالة الأسرة (الداخلي والعناية)"
          subtitle={`إجمالي ${totalBeds} سرير بالمستشفى`}
          className="lg:col-span-4"
        >
          <div className="h-52 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bedStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke={isDark ? "#0f172a" : "#ffffff"}
                  strokeWidth={2}
                >
                  {bedStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {bedStatusData.map((b) => (
              <div
                key={b.name}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 text-xs"
              >
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: b.color }} />
                  {b.name}
                </span>
                <span className="font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {b.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Today Queue + Alerts & Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          title="طابور العيادات الخارجية الحالي"
          subtitle="تحديث مباشر من الاستقبال والتمريض والعيادات"
          className="lg:col-span-7"
          noPadding
          action={
            <Link
              href="/reception"
              className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:text-teal-800 inline-flex items-center gap-1"
            >
              عرض الكل <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">الدور</th>
                  <th className="px-4 py-3">المريض</th>
                  <th className="px-4 py-3">العيادة والطبيب</th>
                  <th className="px-4 py-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.appointments.slice(0, 6).map((apt) => {
                  const patient = state.patients.find((p) => p.id === apt.patientId);
                  const dept = state.departments.find((d) => d.id === apt.departmentId);
                  const doc = state.staff.find((s) => s.id === apt.doctorId);
                  const st = STATUS_META[apt.status] ?? STATUS_META.booked;
                  return (
                    <tr key={apt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-extrabold text-teal-700 dark:text-teal-400">
                        {apt.queueNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                          {patient?.fullName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">{patient?.mrn}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{dept?.nameAr}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{doc?.name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Critical Alerts & Quick Hospital Status */}
        <div className="lg:col-span-5 space-y-5">
          <Card title="تنبيهات طبية وإدارية عاجلة" subtitle="تتطلب متابعة فورية">
            <div className="space-y-2.5">
              {state.emergencyCases
                .filter((e) => e.triageLevel <= 2 && e.status !== "discharged")
                .map((er) => {
                  const p = state.patients.find((x) => x.id === er.patientId);
                  return (
                    <Link
                      key={er.id}
                      href="/emergency"
                      className="flex items-start gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 hover:bg-rose-100/70 dark:hover:bg-rose-950/70 transition"
                    >
                      <Siren className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                          حالة طوارئ حرجة ({er.erNumber}) — {p?.fullName}
                        </p>
                        <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5 truncate">
                          {er.chiefComplaint} • {er.bedNumber}
                        </p>
                      </div>
                    </Link>
                  );
                })}

              {lowStockDrugs.slice(0, 2).map((drug) => (
                <Link
                  key={drug.id}
                  href="/pharmacy"
                  className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70 hover:bg-amber-100/70 dark:hover:bg-amber-950/70 transition"
                >
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                      تنبيه نقص رصيد دوائي: {drug.brandName}
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                      الرصيد المتبقي: {drug.stockQty} عبوة (حد إعادة الطلب: {drug.reorderLevel})
                    </p>
                  </div>
                </Link>
              ))}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <Link
                  href="/icu"
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-600 text-center transition"
                >
                  <HeartPulse className="w-5 h-5 text-rose-600 dark:text-rose-400 mx-auto" />
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                    {state.admissions.filter((a) => a.icuMetrics && a.status === "admitted").length} حالات
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">العناية ICU</p>
                </Link>
                <Link
                  href="/surgery"
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-600 text-center transition"
                >
                  <Scissors className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mx-auto" />
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                    {state.surgeries.length} عمليات
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">جدول اليوم OR</p>
                </Link>
                <Link
                  href="/patients"
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-teal-300 dark:hover:border-teal-600 text-center transition"
                >
                  <Users className="w-5 h-5 text-teal-600 dark:text-teal-400 mx-auto" />
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 mt-1.5">
                    {state.patients.length} مريض
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">ملف موحد MPI</p>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
