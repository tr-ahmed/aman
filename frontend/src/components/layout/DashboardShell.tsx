"use client";

import React, { Suspense, startTransition, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Bell,
  BookOpen,
  Boxes,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Cpu,
  CreditCard,
  Droplet,
  Dumbbell,
  FlaskConical,
  HeartPulse,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MonitorPlay,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Pill,
  Radio,
  RotateCcw,
  ScanLine,
  Scissors,
  Search,
  Settings,
  Shield,
  Siren,
  Stethoscope,
  Sun,
  UserCog,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { useFeatureFlags } from "@/store/FeatureFlagsContext";
import {
  DEMO_USERS,
  ROLE_HOME_ROUTE,
  ROLE_LABELS,
  canRoleAccessRoute,
} from "@/data/catalogs";
import { API_CONFIG } from "@/services/httpClient";
import type { UserRole } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { OfflineSyncIndicator } from "@/components/layout/OfflineSyncIndicator";
import { scanHospitalDeteriorationRadar } from "@/utils/news2SepsisEngine";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?:
    | "triage"
    | "clinics"
    | "er"
    | "lab"
    | "rad"
    | "pharmacy"
    | "billing"
    | "blood"
    | "inventory"
    | "assets";
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "العمليات الطبية (العيادات)",
    items: [
      { href: "/", label: "لوحة التحكم", icon: LayoutDashboard },
      { href: "/command-center", label: "مركز القيادة الحي (Twin)", icon: Radio },
      { href: "/reception", label: "الاستقبال والحجز", icon: CalendarCheck },
      { href: "/queue-display", label: "شاشة نداء الدور TV", icon: MonitorPlay },
      { href: "/patients", label: "سجل المرضى الموحد", icon: Users },
      { href: "/triage", label: "التمريض والفرز", icon: Activity, badgeKey: "triage" },
      { href: "/clinics", label: "العيادات والملف الطبي", icon: Stethoscope, badgeKey: "clinics" },
    ],
  },
  {
    title: "الطوارئ والرعاية الحرجة",
    items: [
      { href: "/emergency", label: "قسم الطوارئ (ER)", icon: Siren, badgeKey: "er" },
      { href: "/inpatient", label: "الأقسام الداخلية والأسرة", icon: BedDouble },
      { href: "/icu", label: "العناية المركزة (ICU)", icon: HeartPulse },
      { href: "/surgery", label: "غرف العمليات (OR)", icon: Scissors },
    ],
  },
  {
    title: "التشخيص والدواء والخدمات المساندة",
    items: [
      { href: "/laboratory", label: "المعمل المركزي (LIS)", icon: FlaskConical, badgeKey: "lab" },
      { href: "/radiology", label: "الأشعة التشخيصية (RIS)", icon: ScanLine, badgeKey: "rad" },
      { href: "/blood-bank", label: "بنك الدم المركزي", icon: Droplet, badgeKey: "blood" },
      { href: "/pharmacy", label: "الصيدلية الإكلينيكية", icon: Pill, badgeKey: "pharmacy" },
      { href: "/inventory", label: "المخازن الطبية والمشتريات", icon: Boxes, badgeKey: "inventory" },
      { href: "/physiotherapy", label: "العلاج الطبيعي والتأهيل", icon: Dumbbell },
    ],
  },
  {
    title: "الإدارة والمالية والتشغيل",
    items: [
      { href: "/billing", label: "الخزنة والتأمين ونسب الأطباء", icon: CreditCard, badgeKey: "billing" },
      { href: "/accounting", label: "القيود اليومية والحسابات", icon: BookOpen },
      { href: "/maintenance", label: "بلاغات الأعطال والصيانة", icon: Wrench },
      { href: "/assets", label: "الأجهزة الطبية والتعقيم CSSD", icon: Cpu, badgeKey: "assets" },
      { href: "/hr", label: "الموارد البشرية والورديات", icon: UserCog },
      { href: "/reports", label: "التقارير والتحليلات", icon: BarChart3 },
      { href: "/admin-forms", label: "أذون الصرف والنماذج الإدارية", icon: ClipboardList },
      { href: "/users", label: "المستخدمون والأدوار والصلاحيات", icon: Users },
      { href: "/audit", label: "سجل التدقيق وأمان النظام", icon: Shield },
      { href: "/settings", label: "الإعدادات والصلاحيات", icon: Settings },
    ],
  },
];

const ROLE_QUICK_ACTION: Record<
  UserRole,
  { href: string; label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  admin: { href: "/reception", label: "حجز سريع", icon: ClipboardList },
  reception: { href: "/reception", label: "حجز كشف جديد", icon: CalendarCheck },
  nurse: { href: "/triage", label: "فرز مريض الآن", icon: Activity },
  doctor: { href: "/clinics", label: "شاشة الكشف", icon: Stethoscope },
  emergency: { href: "/emergency", label: "لوحة الطوارئ", icon: Siren },
  lab: { href: "/laboratory", label: "طلبات المعمل", icon: FlaskConical },
  radiology: { href: "/radiology", label: "قائمة الأشعة", icon: ScanLine },
  pharmacy: { href: "/pharmacy", label: "صرف الروشتات", icon: Pill },
  cashier: { href: "/billing", label: "تحصيل فاتورة", icon: CreditCard },
  hr: { href: "/hr", label: "إدارة الطاقم", icon: UserCog },
};

function isRouteAllowedForRole(
  role: UserRole,
  pathname: string,
  roles: { id: string; allowedRoutes: string[] }[]
): boolean {
  if (role === "admin") return true;
  if (canRoleAccessRoute(role, pathname)) return true;
  const dynamicRole = roles.find((r) => r.id === role);
  if (!dynamicRole) return false;
  if (pathname === "/") return dynamicRole.allowedRoutes.includes("/");
  return dynamicRole.allowedRoutes.some((r) => r !== "/" && pathname.startsWith(r));
}

function SidebarNav({
  onNavigate,
  badges,
  role,
  rbacStrictMode,
  collapsed,
  navFilter,
}: {
  onNavigate?: () => void;
  badges: Record<string, number>;
  role: UserRole;
  rbacStrictMode: boolean;
  collapsed: boolean;
  navFilter: string;
}) {
  const pathname = usePathname();
  const { state } = useHis();
  const { flags } = useFeatureFlags();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const query = navFilter.trim().toLowerCase();

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.href === "/command-center" && !flags.commandCenterTwin) return false;
      if (item.href === "/queue-display" && !flags.tvQueueDisplay) return false;
      if (item.href === "/radiology" && !flags.radiologyModule) return false;
      const allowed = !rbacStrictMode || isRouteAllowedForRole(role, item.href, state.roles);
      if (!allowed) return false;
      if (!query) return true;
      return (
        item.label.toLowerCase().includes(query) || item.href.toLowerCase().includes(query)
      );
    }),
  })).filter((g) => g.items.length > 0);

  return (
    <nav className={`flex-1 overflow-y-auto py-3 ${collapsed ? "px-2 space-y-3" : "px-3 space-y-4"}`}>
      {visibleGroups.length === 0 ? (
        !collapsed && (
          <div className="px-3 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
            لا توجد أقسام مطابقة لـ &quot;{navFilter}&quot;
          </div>
        )
      ) : (
        visibleGroups.map((group, groupIdx) => {
          const isGroupCollapsed = !collapsed && !query && !!collapsedGroups[group.title];

          return (
            <div key={group.title}>
              {collapsed ? (
                groupIdx > 0 && (
                  <div className="mx-3 mb-2.5 h-px bg-teal-100/80 dark:bg-slate-800" />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.title)}
                  className="w-full flex items-center justify-between px-3 mb-1.5 text-[11px] font-extrabold text-slate-400 dark:text-slate-500 hover:text-teal-700 dark:hover:text-teal-400 tracking-wide transition cursor-pointer"
                >
                  <span className="truncate">{group.title}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                      isGroupCollapsed ? "rotate-90" : ""
                    }`}
                  />
                </button>
              )}

              {!isGroupCollapsed && (
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    const badgeCount = item.badgeKey ? badges[item.badgeKey] ?? 0 : 0;
                    const isUrgent =
                      item.badgeKey === "er" ||
                      item.badgeKey === "blood" ||
                      item.badgeKey === "assets";

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          title={collapsed ? `${item.label}${badgeCount > 0 ? ` (${badgeCount})` : ""}` : undefined}
                          className={`group relative flex items-center rounded-xl font-semibold transition-all duration-150 ${
                            collapsed
                              ? "justify-center w-10 h-10 mx-auto"
                              : "justify-between gap-2.5 px-3 py-2 text-[13px]"
                          } ${
                            isActive
                              ? "bg-teal-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                                isActive
                                  ? "text-white"
                                  : "text-slate-400 dark:text-slate-500 group-hover:text-teal-600 dark:group-hover:text-teal-400"
                              }`}
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </span>

                          {badgeCount > 0 &&
                            (collapsed ? (
                              <span
                                className={`absolute top-1.5 left-1.5 w-2 h-2 rounded-full ring-2 ${
                                  isActive
                                    ? "bg-white ring-teal-600"
                                    : isUrgent
                                      ? "bg-rose-500 ring-white dark:ring-slate-900"
                                      : "bg-teal-500 ring-white dark:ring-slate-900"
                                }`}
                              />
                            ) : (
                              <span
                                className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full min-w-[22px] text-center tabular-nums ${
                                  isActive
                                    ? "bg-white/25 text-white"
                                    : isUrgent
                                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300"
                                      : "bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300"
                                }`}
                              >
                                {badgeCount}
                              </span>
                            ))}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })
      )}
    </nav>
  );
}

function MobileBottomNav({
  onOpenMenu,
  onOpenSearch,
}: {
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      aria-label="التنقل السريع للجوال"
      className="fixed bottom-3 inset-x-3 z-30 lg:hidden bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md rounded-[24px] ring-1 ring-teal-100/90 dark:ring-slate-800 px-2 py-1.5 shadow-[0_14px_34px_-8px_rgba(13,148,136,0.28)] dark:shadow-[0_14px_34px_-8px_rgba(0,0,0,0.65)] no-print"
    >
      <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
            isActive("/")
              ? "text-teal-600 dark:text-teal-400 bg-teal-50/90 dark:bg-teal-950/50"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">الرئيسية</span>
        </Link>

        <Link
          href="/reception"
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
            isActive("/reception")
              ? "text-teal-600 dark:text-teal-400 bg-teal-50/90 dark:bg-teal-950/50"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">الاستقبال</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex flex-col items-center justify-center py-1.5 rounded-2xl text-white bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] shadow-[0_6px_16px_-4px_rgba(13,148,136,0.55)] cursor-pointer"
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">بحث</span>
        </button>

        <Link
          href="/patients"
          className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
            isActive("/patients")
              ? "text-teal-600 dark:text-teal-400 bg-teal-50/90 dark:bg-teal-950/50"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">المرضى</span>
        </Link>

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center py-1.5 rounded-2xl text-slate-500 dark:text-slate-400 hover:text-teal-600 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">الأقسام</span>
        </button>
      </div>
    </nav>
  );
}

function RouteGuard({
  role,
  rbacStrictMode,
  children,
}: {
  role: UserRole;
  rbacStrictMode: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { state } = useHis();
  const isAllowed = !rbacStrictMode || isRouteAllowedForRole(role, pathname, state.roles);

  if (isAllowed) return <>{children}</>;

  return (
    <div className="max-w-lg mx-auto mt-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-sm space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
        <Lock className="w-7 h-7" />
      </div>
      <div>
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
          صلاحية محدودة — هذا القسم غير مصرح لدورك الحالي
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
          حسابك الحالي مسجل بصلاحية{" "}
          <strong className="text-teal-700 dark:text-teal-400">{ROLE_LABELS[role]}</strong>. يرجى
          العودة لمساحة عملك أو التواصل مع مدير النظام لتعديل الصلاحيات.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <Link
          href={ROLE_HOME_ROUTE[role]}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-[#14b8a6] to-[#0f766e] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-teal-600/25 hover:opacity-95 transition"
        >
          العودة لقسم {ROLE_LABELS[role]}
        </Link>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    rbacStrictMode,
    toasts,
    dismissToast,
    switchUserByRole,
    resetDemoData,
    logout,
  } = useHis();
  const { isDark, toggleTheme } = useTheme();
  const { flags } = useFeatureFlags();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarCollapsed = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("alaman-sidebar-change", onStoreChange);
      window.addEventListener("storage", onStoreChange);
      return () => {
        window.removeEventListener("alaman-sidebar-change", onStoreChange);
        window.removeEventListener("storage", onStoreChange);
      };
    },
    () => {
      try {
        return localStorage.getItem("alaman_sidebar_collapsed") === "1";
      } catch {
        return false;
      }
    },
    () => false
  );
  const [navFilter, setNavFilter] = useState("");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [offlineBanner, setOfflineBanner] = useState<{ offline: boolean; count: number }>({
    offline: false,
    count: 0,
  });

  const toggleSidebarCollapsed = () => {
    try {
      const next = !sidebarCollapsed;
      localStorage.setItem("alaman_sidebar_collapsed", next ? "1" : "0");
      window.dispatchEvent(new Event("alaman-sidebar-change"));
    } catch {
      // ignore storage errors
    }
  };

  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    try {
      const ok =
        window.sessionStorage.getItem("aman_his_auth") === "1" ||
        window.localStorage.getItem("aman_his_auth") === "1";
      if (!ok) {
        router.replace("/login");
        return;
      }
    } catch {
      // ignore storage errors
    }
    startTransition(() => {
      setAuthReady(true);
    });
  }, [router]);

  useEffect(() => {
    const onUnauthorized = () => {
      logout();
      router.replace("/login");
    };
    window.addEventListener("aman-his-unauthorized", onUnauthorized);
    return () => window.removeEventListener("aman-his-unauthorized", onUnauthorized);
  }, [logout, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const badges: Record<string, number> = {
    triage: state.appointments.filter((a) => a.status === "arrived" || a.status === "booked").length,
    clinics: state.appointments.filter(
      (a) => a.status === "triaged" || a.status === "in_consultation"
    ).length,
    er: state.emergencyCases.filter((e) => e.status !== "discharged" && e.status !== "admitted")
      .length,
    lab: state.labOrders.filter((l) => l.status !== "completed").length,
    rad: state.radiologyOrders.filter((r) => r.status !== "reported").length,
    pharmacy: state.dispenseOrders.filter((d) => d.status === "pending").length,
    billing: state.invoices.filter((i) => i.status !== "paid").length,
    blood: state.bloodRequests.filter((b) => b.status === "requested" || b.status === "cross_matched").length,
    inventory: state.requisitions.filter((r) => r.status === "pending").length,
    assets: state.equipment.filter((e) => e.status === "faulty").length,
  };

  // Dynamic Live Operational & Clinical Notifications (including Live NEWS2 / Sepsis Radar!)
  const radarAlerts = flags.news2SepsisRadar
    ? scanHospitalDeteriorationRadar({
        admissions: state.admissions,
        beds: state.beds,
        patients: state.patients,
        vitals: state.vitals,
      })
        .filter((r) => r.evaluation.riskLevel === "high" || r.evaluation.sepsisSuspected)
        .map((r) => ({
          id: `al-news2-${r.id}`,
          severity: "critical" as const,
          title: `رادار NEWS2 حرج (${r.evaluation.totalScore}) — ${r.patientName}`,
          detail: `${r.locationLabel}${r.evaluation.sepsisSuspected ? " • اشتباه Sepsis" : ""}`,
          href: r.href,
        }))
    : [];

  const liveAlerts: {
    id: string;
    severity: "critical" | "warning" | "info";
    title: string;
    detail: string;
    href: string;
  }[] = [
    ...radarAlerts,
    ...state.emergencyCases
      .filter((e) => e.triageLevel <= 2 && e.status !== "discharged" && e.status !== "admitted")
      .map((e) => ({
        id: `al-er-${e.id}`,
        severity: "critical" as const,
        title: `حالة طوارئ حرجة (${e.erNumber})`,
        detail: `${e.chiefComplaint} — ${e.bedNumber}`,
        href: "/emergency",
      })),
    ...state.bloodRequests
      .filter((b) => b.status === "requested")
      .map((b) => ({
        id: `al-bb-${b.id}`,
        severity: "critical" as const,
        title: `طلب دم بانتظار التوافق (${b.bloodGroup})`,
        detail: `${b.departmentName} — ${b.component}`,
        href: "/blood-bank",
      })),
    ...state.equipment
      .filter((eq) => eq.status === "faulty")
      .map((eq) => ({
        id: `al-eq-${eq.id}`,
        severity: "warning" as const,
        title: `عطل جهاز طبي: ${eq.assetCode}`,
        detail: `${eq.name} (${eq.departmentName})`,
        href: "/assets",
      })),
    ...state.drugs
      .filter((d) => d.stockQty <= d.reorderLevel)
      .slice(0, 3)
      .map((d) => ({
        id: `al-drg-${d.id}`,
        severity: "warning" as const,
        title: `نقص رصيد دوائي: ${d.brandName}`,
        detail: `المتبقي ${d.stockQty} عبوة (الحد الأدنى ${d.reorderLevel})`,
        href: "/pharmacy",
      })),
    ...state.medicalSupplies
      .filter((s) => s.stockQty <= s.reorderLevel)
      .slice(0, 2)
      .map((s) => ({
        id: `al-sup-${s.id}`,
        severity: "info" as const,
        title: `نقص مستلزمات: ${s.nameAr}`,
        detail: `المتبقي ${s.stockQty} ${s.unit}`,
        href: "/inventory",
      })),
  ];

  const quickMatches =
    quickQuery.trim().length >= 2
      ? state.patients
          .filter(
            (p) =>
              p.fullName.includes(quickQuery.trim()) ||
              p.phone.includes(quickQuery.trim()) ||
              p.mrn.toLowerCase().includes(quickQuery.trim().toLowerCase())
          )
          .slice(0, 5)
      : [];

  const quickAction = ROLE_QUICK_ACTION[state.currentUser.role];
  const QuickActionIcon = quickAction.icon;
  const canSearchPatients =
    !rbacStrictMode ||
    isRouteAllowedForRole(state.currentUser.role, "/patients", state.roles);

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#090d16] transition-colors duration-200">
      {/* Auth Gate Overlay (keeps {children} mounted for Next.js 16 instant-navigation validation) */}
      {!authReady && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white dark:bg-[#090d16]">
          <div className="flex flex-col items-center gap-3">
            <HospitalLogo variant="mark" className="w-14 h-14 animate-pulse" />
            <p className="text-xs font-bold text-slate-400">جاري التحميل...</p>
          </div>
        </div>
      )}
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Clean Floating Rounded Sidebar */}
      <aside
        className={`fixed lg:sticky top-3 lg:top-3.5 right-3 lg:right-auto z-50 lg:z-40 h-[calc(100vh-1.5rem)] lg:h-[calc(100vh-1.75rem)] lg:mr-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_4px_24px_-6px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden transition-all duration-200 ease-out no-print shrink-0 ${
          sidebarCollapsed ? "w-[264px] lg:w-[74px]" : "w-[264px]"
        } ${mobileOpen ? "translate-x-0 opacity-100" : "translate-x-[calc(100%+2rem)] opacity-0 lg:opacity-100 lg:translate-x-0"}`}
      >
        {/* Clean Minimal Brand Header */}
        <div className="shrink-0 border-b border-slate-100 dark:border-slate-800/80">
          <div
            className={`h-16 flex items-center ${
              sidebarCollapsed ? "lg:justify-center lg:px-2 px-4 justify-between" : "justify-between px-4 gap-2"
            }`}
          >
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? "lg:justify-center" : ""}`}
            >
              <HospitalLogo variant="mark" className="w-8 h-8 shrink-0" />
              <div className={`min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                <p className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate leading-tight">
                  {state.settings.nameAr}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {ROLE_LABELS[state.currentUser.role]} • HIS
                </p>
              </div>
            </Link>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="إغلاق القائمة"
              className="lg:hidden p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Desktop Collapse Button (when expanded) */}
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                title="طي القائمة الجانبية"
                aria-label="طي القائمة الجانبية"
                className="hidden lg:flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Expand Button (when collapsed) */}
        {sidebarCollapsed && (
          <div className="hidden lg:flex justify-center pt-1 pb-1">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title="توسيع القائمة الجانبية"
              aria-label="توسيع القائمة الجانبية"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-teal-50/80 dark:bg-slate-800 text-teal-600 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clean Sidebar Quick Module Filter (visible when expanded) */}
        <div className={`px-3 pt-3 pb-1 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
          <div className="relative flex items-center rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus-within:border-teal-500/50 focus-within:bg-white dark:focus-within:bg-slate-900 transition">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 pointer-events-none" />
            <input
              type="text"
              value={navFilter}
              onChange={(e) => setNavFilter(e.target.value)}
              placeholder="تصفية الأقسام..."
              className="w-full bg-transparent border-0 outline-none pr-8 pl-7 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
            />
            {navFilter && (
              <button
                type="button"
                onClick={() => setNavFilter("")}
                aria-label="مسح التصفية"
                className="absolute left-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <Suspense fallback={<div className="flex-1 p-4 text-xs text-slate-400">جاري التحميل...</div>}>
          <SidebarNav
            onNavigate={() => setMobileOpen(false)}
            badges={badges}
            role={state.currentUser.role}
            rbacStrictMode={rbacStrictMode}
            collapsed={sidebarCollapsed}
            navFilter={navFilter}
          />
        </Suspense>

        {/* Bottom Production Status Footer */}
        <div
          className={`border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-950/50 shrink-0 ${
            sidebarCollapsed ? "lg:p-2 p-3 space-y-2" : "p-3 space-y-2"
          }`}
        >
          <div
            className={`flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1.5 ${
              sidebarCollapsed ? "lg:justify-center" : ""
            }`}
          >
            <span className="flex items-center gap-1.5 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                {API_CONFIG.useMock ? "جاهز لربط الخادم" : "متصل بالخادم"}
              </span>
            </span>
            <span
              className={`font-mono text-[10px] text-teal-700/70 dark:text-teal-400/70 font-bold ${
                sidebarCollapsed ? "lg:hidden" : ""
              }`}
            >
              HIS v2.0
            </span>
          </div>

          {API_CONFIG.useMock && (
            <button
              type="button"
              onClick={resetDemoData}
              title="إعادة تهيئة البيانات"
              className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600 transition cursor-pointer ${
                sidebarCollapsed ? "lg:px-0 px-3" : "px-3"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                إعادة تهيئة البيانات
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 px-3 sm:px-5 lg:px-4">
        {/* Clean Floating Rounded Header */}
        <header className="sticky top-3 lg:top-3.5 z-30 mt-3 lg:mt-3.5 h-15 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] px-3 sm:px-5 flex items-center justify-between gap-2.5 sm:gap-3 no-print transition-all">
          <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Compact Mobile Brand Title */}
            <Link href="/" className="flex sm:hidden items-center gap-2 min-w-0">
              <HospitalLogo variant="mark" className="w-7 h-7" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                {state.settings.nameAr}
              </span>
            </Link>

            {/* Clean Global Patient Search */}
            {canSearchPatients && (
              <div className="relative flex-1 max-w-md hidden sm:block">
                <div className="flex items-center rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-transparent focus-within:border-teal-500/60 focus-within:bg-white dark:focus-within:bg-slate-900 px-3 h-9 transition">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="بحث سريع عن مريض بالاسم أو الموبايل أو MRN..."
                    className="w-full bg-transparent border-0 outline-none px-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                {quickMatches.length > 0 && (
                  <div className="absolute top-full mt-2.5 right-0 left-0 bg-white dark:bg-slate-900 rounded-3xl border border-teal-100 dark:border-slate-700 shadow-2xl py-2 z-50 overflow-hidden">
                    {quickMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setQuickQuery("");
                          router.push(`/patients?selected=${p.id}`);
                        }}
                        className="w-full px-4 py-2.5 text-right hover:bg-teal-50/80 dark:hover:bg-teal-950/60 flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {p.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.phone}</p>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/70 px-2.5 py-0.5 rounded-full shrink-0">
                          {p.mrn}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Left Controls (in RTL): Pill Buttons echoing Login Page */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Offline-First Resiliency & Sync Indicator */}
            {flags.offlineFirstSync && (
              <OfflineSyncIndicator
                onOfflineBannerStateChange={(offline, count) =>
                  setOfflineBanner((prev) =>
                    prev.offline === offline && prev.count === count ? prev : { offline, count }
                  )
                }
              />
            )}

            {/* Command Palette Trigger */}
            {flags.quickCommandPalette && (
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                title="الأوامر والانتقال السريع (Ctrl+K)"
                aria-label="الأوامر والانتقال السريع"
                className="inline-flex items-center gap-2 p-2 xl:px-3 xl:py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <Search className="w-4 h-4 xl:w-3.5 xl:h-3.5 text-slate-400" />
                <span className="hidden xl:inline">انتقال سريع</span>
                <kbd className="hidden xl:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500">
                  Ctrl+K
                </kbd>
              </button>
            )}

            {/* Live Notification Center Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="مركز الإشعارات والتنبيهات"
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {liveAlerts.length > 0 && (
                  <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                    {liveAlerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="fixed sm:absolute left-4 sm:left-0 right-4 sm:right-auto top-[84px] sm:top-auto sm:mt-2.5 sm:w-96 bg-white dark:bg-slate-900 rounded-3xl border border-teal-100 dark:border-slate-700 shadow-2xl overflow-hidden z-50">
                    <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        مركز التنبيهات الطبية والتشغيلية ({liveAlerts.length})
                      </p>
                      <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
                        تحديث لحظي
                      </span>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {liveAlerts.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-400">
                          لا توجد تنبيهات حرجة حالياً — جميع الأقسام مستقرة.
                        </p>
                      ) : (
                        liveAlerts.map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              router.push(al.href);
                            }}
                            className="w-full px-4 py-3 text-right hover:bg-teal-50/50 dark:hover:bg-slate-800/70 flex items-start gap-2.5 transition cursor-pointer"
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                                al.severity === "critical"
                                  ? "bg-rose-500 animate-pulse"
                                  : al.severity === "warning"
                                    ? "bg-amber-500"
                                    : "bg-sky-500"
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                {al.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {al.detail}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "التبديل إلى المود الفاتح" : "التبديل إلى المود الليلي"}
              title={isDark ? "المود الفاتح (Light Mode)" : "المود الليلي (Dark Mode)"}
              className="inline-flex items-center gap-1.5 p-2 xl:px-3 xl:py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span className="hidden xl:inline text-xs font-bold text-slate-700 dark:text-slate-200">
                {isDark ? "فاتح" : "ليلي"}
              </span>
            </button>

            <Link
              href={quickAction.href}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition"
            >
              <QuickActionIcon className="w-3.5 h-3.5" />
              {quickAction.label}
            </Link>

            {/* Authenticated User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="flex items-center gap-2 p-1 sm:pl-2.5 sm:pr-1.5 sm:py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-teal-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {state.currentUser.name.slice(0, 2)}
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight max-w-[110px] truncate">
                    {state.currentUser.name}
                  </p>
                  <p className="text-[10px] text-[#0d9488] dark:text-teal-400 font-bold leading-tight">
                    {ROLE_LABELS[state.currentUser.role]}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {roleMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setRoleMenuOpen(false)}
                  />
                  <div className="fixed sm:absolute left-4 sm:left-0 right-4 sm:right-auto top-[84px] sm:top-auto sm:mt-2.5 sm:w-72 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-1">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {state.currentUser.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {state.currentUser.title}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        <Shield className="w-3 h-3" />
                        {ROLE_LABELS[state.currentUser.role]}
                      </span>
                    </div>

                    {state.currentUser.role === "admin" && (
                      <div className="p-1.5 border-b border-slate-100 dark:border-slate-800 space-y-0.5">
                        <Link
                          href="/users"
                          onClick={() => setRoleMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <Users className="w-3.5 h-3.5 text-teal-600" />
                          إدارة المستخدمين والصلاحيات
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setRoleMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <Settings className="w-3.5 h-3.5 text-teal-600" />
                          إعدادات المستشفى والربط البرمجي
                        </Link>
                      </div>
                    )}

                    {API_CONFIG.useMock && (
                      <div className="border-b border-slate-100 dark:border-slate-800 py-1.5">
                        <p className="px-4 pb-1 text-[10.5px] font-extrabold text-slate-400">
                          تبديل سريع بين حسابات الأقسام
                        </p>
                        <div className="max-h-56 overflow-y-auto">
                          {DEMO_USERS.map((u) => {
                            const active = u.role === state.currentUser.role;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  switchUserByRole(u.role);
                                  setRoleMenuOpen(false);
                                  router.push(ROLE_HOME_ROUTE[u.role]);
                                }}
                                className={`w-full px-4 py-1.5 text-right flex items-center justify-between gap-2 hover:bg-teal-50/60 dark:hover:bg-slate-800/80 transition cursor-pointer ${
                                  active ? "bg-teal-50/90 dark:bg-teal-950/60" : ""
                                }`}
                              >
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                  {u.name}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    active
                                      ? "bg-teal-600 text-white"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                  }`}
                                >
                                  {ROLE_LABELS[u.role]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="p-1.5">
                      <Link
                        href="/login"
                        onClick={() => {
                          logout();
                          setRoleMenuOpen(false);
                        }}
                        className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        تسجيل الخروج
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Offline Continuity Banner (shown only when offline / simulated outage) */}
        {flags.offlineFirstSync && offlineBanner.offline && (
          <div className="mt-3 px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs font-extrabold text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 shadow-xs no-print">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
              وضع الاستمرارية بدون إنترنت نشط — جميع الحجوزات والروشتات والفواتير تُحفظ محلياً وستتم مزامنتها تلقائياً فور عودة الاتصال.
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[11px]">
              قيد الانتظار: {offlineBanner.count}
            </span>
          </div>
        )}

        {/* Page Container with RBAC Route Guard */}
        <main className="his-page-content flex-1 py-4 sm:py-5 pb-24 lg:pb-8 max-w-[1640px] w-full mx-auto">
          <Suspense fallback={<div className="p-8 text-sm text-slate-400">جاري التحميل...</div>}>
            <RouteGuard
              role={state.currentUser.role}
              rbacStrictMode={rbacStrictMode}
            >
              {children}
            </RouteGuard>
          </Suspense>
        </main>
      </div>

      {/* Floating Mobile Bottom Quick-Nav Bar */}
      <Suspense fallback={null}>
        <MobileBottomNav
          onOpenMenu={() => setMobileOpen(true)}
          onOpenSearch={() => setCmdOpen(true)}
        />
      </Suspense>

      {/* Global Command Palette (Ctrl + K) */}
      {flags.quickCommandPalette && (
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      )}

      {/* Live Toast Notifications */}
      <div className="fixed bottom-24 lg:bottom-4 left-4 right-4 sm:right-auto z-50 space-y-2 sm:max-w-sm w-auto sm:w-full pointer-events-none no-print">
        {toasts.map((t) => {
          const styles = {
            success: "bg-emerald-900/95 text-white border-emerald-700",
            warning: "bg-amber-900/95 text-white border-amber-700",
            info: "bg-slate-900/95 dark:bg-slate-800/95 text-white border-slate-700",
            error: "bg-rose-900/95 text-white border-rose-700",
          };
          const Icon =
            t.type === "success"
              ? CheckCircle2
              : t.type === "warning" || t.type === "error"
                ? AlertTriangle
                : Info;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-2xl border shadow-xl backdrop-blur-sm ${styles[t.type]}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold">{t.title}</p>
                {t.description && <p className="text-[11px] opacity-85 mt-0.5">{t.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
