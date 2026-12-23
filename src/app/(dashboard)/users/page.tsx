"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { ROLE_HOME_ROUTE } from "@/data/catalogs";
import type { RolePermissions, SystemUser, UserRole } from "@/types/his";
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

const ALL_SYSTEM_MODULES: { route: string; label: string; group: string }[] = [
  { route: "/", label: "لوحة التحكم الرئيسية", group: "العمليات الطبية" },
  { route: "/reception", label: "الاستقبال والحجز", group: "العمليات الطبية" },
  { route: "/queue-display", label: "شاشة نداء الدور TV", group: "العمليات الطبية" },
  { route: "/patients", label: "سجل المرضى الموحد (MPI)", group: "العمليات الطبية" },
  { route: "/triage", label: "التمريض والفرز (Vitals)", group: "العمليات الطبية" },
  { route: "/clinics", label: "العيادات والملف الطبي (EMR)", group: "العمليات الطبية" },
  { route: "/emergency", label: "قسم الطوارئ (ER)", group: "الطوارئ والرعاية الحرجة" },
  { route: "/inpatient", label: "الأقسام الداخلية والأسرة", group: "الطوارئ والرعاية الحرجة" },
  { route: "/icu", label: "العناية المركزة والحضّانات (ICU)", group: "الطوارئ والرعاية الحرجة" },
  { route: "/surgery", label: "غرف العمليات (OR)", group: "الطوارئ والرعاية الحرجة" },
  { route: "/laboratory", label: "المعمل المركزي (LIS)", group: "التشخيص والدواء" },
  { route: "/radiology", label: "الأشعة التشخيصية (RIS/PACS)", group: "التشخيص والدواء" },
  { route: "/blood-bank", label: "بنك الدم المركزي", group: "التشخيص والدواء" },
  { route: "/pharmacy", label: "الصيدلية الإكلينيكية", group: "التشخيص والدواء" },
  { route: "/inventory", label: "المخازن الطبية والمشتريات", group: "التشخيص والدواء" },
  { route: "/physiotherapy", label: "العلاج الطبيعي والتأهيل", group: "التشخيص والدواء" },
  { route: "/billing", label: "الخزنة والتأمين ونسب الأطباء", group: "الإدارة والمالية" },
  { route: "/assets", label: "الأجهزة الطبية والتعقيم (CSSD)", group: "الإدارة والمالية" },
  { route: "/hr", label: "الموارد البشرية والورديات", group: "الإدارة والمالية" },
  { route: "/reports", label: "التقارير الزمنية والتحليلات (BI)", group: "الإدارة والمالية" },
  { route: "/admin-forms", label: "أذون الصرف والنماذج الإدارية", group: "الإدارة والمالية" },
  { route: "/users", label: "إدارة المستخدمين والأدوار", group: "الإدارة والمالية" },
  { route: "/audit", label: "سجل التدقيق وأمان النظام", group: "الإدارة والمالية" },
  { route: "/settings", label: "الإعدادات وقوائم الأسعار", group: "الإدارة والمالية" },
];

const PERMISSION_META: { key: keyof RolePermissions; label: string; desc: string }[] = [
  { key: "view", label: "عرض البيانات (View)", desc: "قراءة واستعراض الشاشات والسجلات" },
  { key: "create", label: "إضافة وتسجيل (Create)", desc: "إنشاء ملفات وطلبات وفواتير جديدة" },
  { key: "edit", label: "تعديل البيانات (Edit)", desc: "تحديث السجلات وتعديل الحالات" },
  { key: "delete", label: "حذف وإلغاء (Delete)", desc: "حذف السجلات أو إلغاء العمليات الحساسة" },
  { key: "print", label: "طباعة رسمية (Print A4)", desc: "طباعة الروشتات والتقارير والفواتير" },
  { key: "export", label: "تصدير Excel (Export)", desc: "تصدير الكشوفات والتقارير المالية والإحصائية" },
];

export default function UsersAndRolesPage() {
  const {
    state,
    rbacStrictMode,
    toggleRbacStrictMode,
    switchUserByRole,
    addSystemUser,
    updateSystemUser,
    toggleSystemUserActive,
    resetSystemUserPassword,
    addRoleDefinition,
    updateRolePermissions,
    toggleRoleRoute,
    setRoleRoutes,
    deleteCustomRole,
  } = useHis();
  const router = useRouter();

  const [tab, setTab] = useState<"users" | "roles">("users");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  // User Modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [userForm, setUserForm] = useState({
    fullName: "",
    username: "",
    title: "",
    email: "",
    phone: "",
    roleId: "reception",
    departmentId: "",
    isActive: true,
  });

  // Role Management state
  const [selectedRoleId, setSelectedRoleId] = useState<string>(state.roles[0]?.id ?? "admin");
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleForm, setRoleForm] = useState({
    nameAr: "",
    code: "",
    description: "",
  });

  const selectedRole =
    state.roles.find((r) => r.id === selectedRoleId) ?? state.roles[0];

  const getRoleName = (roleId: string) =>
    state.roles.find((r) => r.id === roleId)?.nameAr ?? roleId;

  const getDeptName = (deptId?: string) =>
    deptId ? state.departments.find((d) => d.id === deptId)?.nameAr ?? "—" : "عام / الإدارة";

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.systemUsers.filter((u) => {
      if (roleFilter !== "all" && u.roleId !== roleFilter) return false;
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (q) {
        const hay = `${u.fullName} ${u.username} ${u.email} ${u.phone} ${u.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.systemUsers, search, roleFilter, statusFilter]);

  const activeUsersCount = state.systemUsers.filter((u) => u.isActive).length;
  const inactiveUsersCount = state.systemUsers.length - activeUsersCount;

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      fullName: "",
      username: "",
      title: "",
      email: "",
      phone: "",
      roleId: state.roles[0]?.id ?? "reception",
      departmentId: "",
      isActive: true,
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: SystemUser) => {
    setEditingUser(u);
    setUserForm({
      fullName: u.fullName,
      username: u.username,
      title: u.title,
      email: u.email,
      phone: u.phone,
      roleId: u.roleId,
      departmentId: u.departmentId ?? "",
      isActive: u.isActive,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.fullName.trim() || !userForm.username.trim()) return;
    if (editingUser) {
      updateSystemUser(editingUser.id, {
        ...userForm,
        departmentId: userForm.departmentId || undefined,
      });
    } else {
      addSystemUser({
        ...userForm,
        email: userForm.email.trim() || `${userForm.username.trim()}@aman-elhayat.eg`,
        departmentId: userForm.departmentId || undefined,
      });
    }
    setUserModalOpen(false);
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.nameAr.trim()) return;
    const code = (roleForm.code.trim() || `CUSTOM_${state.roles.length + 1}`).toUpperCase();
    addRoleDefinition({
      nameAr: roleForm.nameAr.trim(),
      code,
      description: roleForm.description.trim() || "دور وظيفي مخصص لإدارة مهام محددة",
      allowedRoutes: ["/", "/patients"],
      permissions: {
        view: true,
        create: true,
        edit: false,
        delete: false,
        print: true,
        export: false,
      },
    });
    setRoleModalOpen(false);
    setRoleForm({ nameAr: "", code: "", description: "" });
  };

  const moduleGroups = useMemo(() => {
    const groups = Array.from(new Set(ALL_SYSTEM_MODULES.map((m) => m.group)));
    return groups.map((g) => ({
      name: g,
      items: ALL_SYSTEM_MODULES.filter((m) => m.group === g),
    }));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="إدارة المستخدمين والأدوار والصلاحيات (Users & RBAC Control)"
        subtitle="إنشاء وتعديل حسابات المستخدمين، إعادة تعيين كلمات المرور، وتخصيص صلاحيات كل دور وظيفي على مستوى الشاشات والإجراءات"
        actions={
          <>
            <button type="button" onClick={toggleRbacStrictMode} className={btnSecondary}>
              <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              {rbacStrictMode ? "تقييد الصلاحيات: مفعّل ✓" : "تقييد الصلاحيات: مفتوح (ديمو)"}
            </button>
            {tab === "users" ? (
              <button type="button" onClick={openAddUser} className={btnPrimary}>
                <UserPlus className="w-4 h-4" />
                إضافة مستخدم جديد
              </button>
            ) : (
              <button type="button" onClick={() => setRoleModalOpen(true)} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                إضافة دور وظيفي جديد
              </button>
            )}
          </>
        }
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="إجمالي حسابات النظام" value={state.systemUsers.length} tone="slate" />
        <StatCard label="حسابات نشطة" value={activeUsersCount} tone="emerald" />
        <StatCard label="حسابات موقوفة" value={inactiveUsersCount} tone="rose" />
        <StatCard label="الأدوار الوظيفية (Roles)" value={state.roles.length} tone="indigo" />
      </div>

      {/* Main Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "users"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />
          إدارة المستخدمين ({state.systemUsers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("roles")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            tab === "roles"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          الأدوار ومصفوفة الصلاحيات ({state.roles.length})
        </button>
      </div>

      {/* ==================== TAB 1: USERS MANAGEMENT ==================== */}
      {tab === "users" && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم، اسم الدخول، الإيميل، أو الهاتف..."
                className={`${inputCls} pr-9 text-xs`}
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={`${inputCls} text-xs`}
            >
              <option value="all">جميع الأدوار الوظيفية</option>
              {state.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nameAr}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
              className={`${inputCls} text-xs`}
            >
              <option value="all">كل الحالات (نشط / موقوف)</option>
              <option value="active">الحسابات النشطة فقط</option>
              <option value="inactive">الحسابات الموقوفة فقط</option>
            </select>
          </div>

          <Card title={`قائمة مستخدمي النظام (${filteredUsers.length})`} noPadding>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">المستخدم والمسمى الوظيفي</th>
                    <th className="py-3 px-3">اسم الدخول / البريد</th>
                    <th className="py-3 px-3">الدور الوظيفي</th>
                    <th className="py-3 px-3">القسم</th>
                    <th className="py-3 px-3">آخر تسجيل دخول</th>
                    <th className="py-3 px-3 text-center">الحالة</th>
                    <th className="py-3 px-4 text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100">{u.fullName}</p>
                        <p className="text-[11px] text-slate-500">{u.title}</p>
                      </td>
                      <td className="py-3 px-3 font-mono" dir="ltr">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-right">@{u.username}</p>
                        <p className="text-[11px] text-slate-500 text-right">{u.email}</p>
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant="indigo">{getRoleName(u.roleId)}</Badge>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        {getDeptName(u.departmentId)}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500" dir="ltr">
                        {u.lastLogin}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant={u.isActive ? "emerald" : "rose"}>
                          {u.isActive ? "نشط" : "موقوف"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            title="تعديل الحساب"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-teal-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => resetSystemUserPassword(u.id)}
                            title="إعادة تعيين كلمة المرور"
                            className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 hover:bg-amber-100 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSystemUserActive(u.id)}
                            title={u.isActive ? "إيقاف الحساب" : "تفعيل الحساب"}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              u.isActive
                                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                                : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100"
                            }`}
                          >
                            {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                          {ROLE_HOME_ROUTE[u.roleId as UserRole] && (
                            <button
                              type="button"
                              onClick={() => {
                                switchUserByRole(u.roleId as UserRole);
                                router.push(ROLE_HOME_ROUTE[u.roleId as UserRole]);
                              }}
                              className="px-2 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-bold hover:bg-teal-700 cursor-pointer"
                            >
                              تجربة
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        لا يوجد مستخدمون مطابقون لمعايير البحث
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ==================== TAB 2: ROLES & GRANULAR PERMISSIONS ==================== */}
      {tab === "roles" && selectedRole && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Roles List Sidebar */}
          <Card title="قائمة الأدوار الوظيفية" className="lg:col-span-4">
            <div className="space-y-2">
              {state.roles.map((r) => {
                const count = state.systemUsers.filter((u) => u.roleId === r.id).length;
                const isSelected = r.id === selectedRole.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRoleId(r.id)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-teal-50 dark:bg-teal-950/40 border-teal-500 shadow-xs"
                        : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-teal-300"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Shield className={`w-4 h-4 shrink-0 ${isSelected ? "text-teal-600" : "text-slate-400"}`} />
                        <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {r.nameAr}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {r.allowedRoutes.length} شاشة • {count} مستخدم
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant={r.isSystemRole ? "slate" : "teal"}>{r.code}</Badge>
                      {!r.isSystemRole && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCustomRole(r.id);
                            setSelectedRoleId("admin");
                          }}
                          className="p-1 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="حذف الدور المخصص"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Permission Editor Panel */}
          <div className="lg:col-span-8 space-y-5">
            <Card
              title={`تخصيص صلاحيات الدور: ${selectedRole.nameAr}`}
              subtitle={selectedRole.description}
              action={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRoleRoutes(
                        selectedRole.id,
                        ALL_SYSTEM_MODULES.map((m) => m.route)
                      )
                    }
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 hover:bg-teal-100 cursor-pointer"
                  >
                    تحديد كل الشاشات
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleRoutes(selectedRole.id, ["/"])}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                  >
                    الحد الأدنى فقط
                  </button>
                </div>
              }
            >
              {/* Action Permissions (CRUD + Print + Export) */}
              <div className="mb-6">
                <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-3">
                  1. صلاحيات الإجراءات والعمليات (Action Permissions)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {PERMISSION_META.map((perm) => {
                    const enabled = selectedRole.permissions[perm.key];
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        onClick={() =>
                          updateRolePermissions(selectedRole.id, { [perm.key]: !enabled })
                        }
                        className={`p-3 rounded-xl border text-right transition cursor-pointer flex items-start justify-between gap-2 ${
                          enabled
                            ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700"
                            : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            {perm.label}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{perm.desc}</p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                            enabled
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 dark:bg-slate-700 text-transparent"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Module / Screen Access Checkboxes */}
              <div className="space-y-4">
                <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  2. الشاشات والأقسام المصرح بالوصول إليها ({selectedRole.allowedRoutes.length} / {ALL_SYSTEM_MODULES.length})
                </h4>
                {moduleGroups.map((group) => (
                  <div key={group.name} className="space-y-2">
                    <p className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      {group.name}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {group.items.map((mod) => {
                        const checked = selectedRole.allowedRoutes.includes(mod.route);
                        return (
                          <label
                            key={mod.route}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                              checked
                                ? "bg-teal-50/70 dark:bg-teal-950/30 border-teal-400 dark:border-teal-700 text-slate-900 dark:text-slate-100"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRoleRoute(selectedRole.id, mod.route)}
                              className="w-4 h-4 accent-teal-600 rounded"
                            />
                            <span className="truncate">{mod.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Add / Edit User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingUser ? `تعديل حساب: ${editingUser.fullName}` : "إضافة مستخدم جديد للنظام"}
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الاسم الكامل *</label>
              <input
                required
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                placeholder="مثال: د. محمد سامي"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>اسم الدخول (Username) *</label>
              <input
                required
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                placeholder="m.samy"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المسمى الوظيفي</label>
              <input
                value={userForm.title}
                onChange={(e) => setUserForm({ ...userForm, title: e.target.value })}
                placeholder="استشاري / محاسب / مسؤول استقبال"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الدور الوظيفي (Role) *</label>
              <select
                value={userForm.roleId}
                onChange={(e) => setUserForm({ ...userForm, roleId: e.target.value })}
                className={inputCls}
              >
                {state.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nameAr} ({r.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>البريد الإلكتروني</label>
              <input
                type="email"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="user@aman-elhayat.eg"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>رقم الموبايل</label>
              <input
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                placeholder="010xxxxxxxx"
                className={inputCls}
                dir="ltr"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>القسم التابع له</label>
              <select
                value={userForm.departmentId}
                onChange={(e) => setUserForm({ ...userForm, departmentId: e.target.value })}
                className={inputCls}
              >
                <option value="">عام / إدارة المستشفى</option>
                {state.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUserModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              {editingUser ? "حفظ التعديلات" : "إنشاء الحساب"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Custom Role Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="إنشاء دور وظيفي جديد (Custom Role)"
      >
        <form onSubmit={handleAddRole} className="space-y-4">
          <div>
            <label className={labelCls}>اسم الدور (بالعربية) *</label>
            <input
              required
              value={roleForm.nameAr}
              onChange={(e) => setRoleForm({ ...roleForm, nameAr: e.target.value })}
              placeholder="مثال: مراجع تأمين طبي / مشرف جودة"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>الكود المختصر (Code)</label>
            <input
              value={roleForm.code}
              onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })}
              placeholder="INSURANCE_AUDITOR"
              className={inputCls}
              dir="ltr"
            />
          </div>
          <div>
            <label className={labelCls}>وصف الدور ومسؤولياته</label>
            <textarea
              rows={2}
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
              placeholder="تحديد نطاق عمل هذا الدور داخل المستشفى..."
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRoleModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              إنشاء الدور
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "slate" | "emerald" | "rose" | "indigo";
}) {
  const cls: Record<string, string> = {
    slate: "text-slate-900 dark:text-slate-100",
    emerald: "text-emerald-600 dark:text-emerald-400",
    rose: "text-rose-600 dark:text-rose-400",
    indigo: "text-indigo-600 dark:text-indigo-400",
  };
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-2xl font-extrabold font-mono mt-1 ${cls[tone]}`}>{value}</p>
    </div>
  );
}
