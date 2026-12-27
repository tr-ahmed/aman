"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import { useTheme } from "@/store/ThemeContext";
import { DEMO_USERS, ROLE_EMAILS, ROLE_HOME_ROUTE, ROLE_LABELS } from "@/data/catalogs";
import { API_CONFIG, setAuthToken } from "@/services/httpClient";
import { hisApi } from "@/services/hisApi";
import type { UserRole } from "@/types/his";
import { HospitalLogo } from "@/components/brand/HospitalLogo";

export default function LoginPage() {
  const { state, switchUserByRole, setCurrentUser, notify } = useHis();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<UserRole>("admin");
  const [username, setUsername] = useState(API_CONFIG.useMock ? ROLE_EMAILS.admin : "");
  const [password, setPassword] = useState(API_CONFIG.useMock ? "123456" : "");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAccountsDrawer, setShowAccountsDrawer] = useState(false);

  const handleSelectQuickAccount = (role: UserRole) => {
    setSelectedRole(role);
    setUsername(ROLE_EMAILS[role]);
    setPassword("123456");
    setErrorMsg(null);
  };

  const markAuthenticated = () => {
    try {
      window.sessionStorage.setItem("aman_his_auth", "1");
      window.localStorage.setItem("aman_his_auth", "1");
    } catch {
      // ignore
    }
  };

  const handleForgotPassword = () => {
    notify(
      "info",
      "استعادة كلمة المرور",
      `يرجى التواصل مع قسم نظم المعلومات بالمستشفى أو الاتصال بالخط الساخن ${state.settings.hotline}`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!API_CONFIG.useMock) {
      setLoading(true);
      try {
        const res = await hisApi.auth.login({ username: username.trim(), password });
        if (res.data?.accessToken) {
          setAuthToken(res.data.accessToken);
          markAuthenticated();
          const role = (res.data.user.role as UserRole) || "admin";
          setCurrentUser({
            id: res.data.user.id,
            name: res.data.user.fullName,
            title: ROLE_LABELS[role] ?? "مستخدم",
            role,
            departmentId: res.data.user.departmentId,
          });
          notify("success", `مرحباً، ${res.data.user.fullName}`, state.settings.nameAr);
          router.push(ROLE_HOME_ROUTE[role] ?? "/");
          return;
        }
        setErrorMsg("اسم المستخدم أو كلمة المرور غير صحيحة.");
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "فشل الاتصال بسيرفر المستشفى — تأكد من بيانات الدخول أو الشبكة."
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password.trim()) {
      setErrorMsg("يرجى إدخال اسم المستخدم وكلمة المرور.");
      return;
    }

    // Resolve matching account from systemUsers or ROLE_EMAILS until live backend is connected
    const matchedSysUser = state.systemUsers.find(
      (u) =>
        u.email.toLowerCase() === cleanUser ||
        u.username.toLowerCase() === cleanUser
    );
    const matchedRoleEntry = (Object.entries(ROLE_EMAILS) as [UserRole, string][]).find(
      ([r, email]) => email.toLowerCase() === cleanUser || r === cleanUser
    );

    if (!matchedSysUser && !matchedRoleEntry) {
      setErrorMsg("حساب المستخدم غير مسجل — تأكد من البريد الإلكتروني أو اسم المستخدم.");
      return;
    }

    if (matchedSysUser && !matchedSysUser.isActive) {
      setErrorMsg("هذا الحساب موقوف حالياً — يرجى مراجعة مدير النظام.");
      return;
    }

    const resolvedRole: UserRole =
      (matchedSysUser?.roleId as UserRole) ?? matchedRoleEntry?.[0] ?? "admin";

    markAuthenticated();
    if (matchedSysUser) {
      setCurrentUser({
        id: matchedSysUser.id,
        name: matchedSysUser.fullName,
        title: matchedSysUser.title,
        role: resolvedRole,
        departmentId: matchedSysUser.departmentId,
      });
    } else {
      switchUserByRole(resolvedRole);
    }
    notify(
      "success",
      `مرحباً بك في ${state.settings.nameAr}`,
      ROLE_LABELS[resolvedRole]
    );
    router.push(ROLE_HOME_ROUTE[resolvedRole] ?? "/");
  };

  return (
    <div className="min-h-screen bg-[#f2f6f4] dark:bg-[#090f0d] flex items-center justify-center p-4 sm:p-8 transition-colors duration-300">
      {/* Main Editorial Photographic 50/50 Split Card */}
      <main
        dir="ltr"
        className="relative w-full max-w-[1040px] min-h-[620px] grid grid-cols-1 lg:grid-cols-2 rounded-2xl bg-white dark:bg-[#0f1715] shadow-[0_24px_70px_-20px_rgba(45,90,76,0.18)] dark:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)] overflow-hidden border border-[#50907C]/20 dark:border-[#50907C]/25"
      >
        {/* Subtle Top Brand Accent Bar (Logo Green + Logo Crimson) */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-1 z-20 flex">
          <div className="flex-1 bg-[#50907C]" />
          <div className="w-28 bg-[#D82028]" />
        </div>

        {/* LEFT PANEL: Editorial Medical Photograph + Logo-Matched Green Gradient Overlay + Tagline */}
        <div className="relative min-h-[300px] lg:min-h-[620px] overflow-hidden flex flex-col justify-end">
          {/* High-Res Stethoscope Editorial Photograph */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/login-medical-photo.jpg"
            alt="طبيب يحمل سماعة طبية — مستشفى أمان الحياة"
            className="absolute inset-0 w-full h-full object-cover object-[74%_center] select-none pointer-events-none"
          />

          {/* Smooth Bottom-Up Brand Sage-Green Fade (matched to #50907C logo) */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#285346] via-[#3f7664]/80 via-35% to-transparent dark:from-[#19352c] dark:via-[#295245]/85" />

          {/* Bottom Brand Lockup & Editorial Tagline */}
          <div dir="rtl" className="relative z-10 p-8 sm:p-10 text-white space-y-3.5">
            <div className="flex items-center gap-3">
              <HospitalLogo
                variant="mark"
                className="w-12 h-12 shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
              />
              <div>
                <p className="text-lg font-black tracking-tight leading-tight">
                  {state.settings.nameAr}
                </p>
                <p className="text-[11px] font-semibold tracking-widest uppercase text-[#d6eee6] font-mono">
                  {state.settings.nameEn}
                </p>
              </div>
            </div>

            <div className="w-12 h-0.5 rounded-full bg-[#D82028]" />

            <p className="text-sm text-white/95 leading-relaxed font-medium max-w-sm">
              رعاية طبية ذكية بلمسة واحدة:
              <br />
              ملفاتك الطبية، عياداتك، وإدارة مستشفاك في نظام واحد متكامل.
            </p>
          </div>
        </div>

        {/* RIGHT PANEL: Clean Login Form with Large Centered Brand Logo (RTL) */}
        <div
          dir="rtl"
          className="relative bg-white dark:bg-[#0f1715] px-7 py-10 sm:px-14 lg:px-16 flex flex-col justify-center"
        >
          {/* Discreet Corner Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "الوضع الفاتح" : "الوضع الليلي"}
            title={isDark ? "الوضع الفاتح" : "الوضع الليلي"}
            className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-[#3f7664] dark:hover:text-amber-300 hover:bg-[#ebf5f1] dark:hover:bg-[#192824] transition cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="w-full max-w-[350px] mx-auto">
            {/* Large, Crisp, Transparent Centered Brand Logo Directly Above Input Fields */}
            <div className="flex flex-col items-center text-center mb-6">
              <HospitalLogo
                variant="full"
                className="w-44 h-36 sm:w-48 sm:h-40 mb-3.5"
              />

              <h1 className="text-2xl sm:text-[26px] font-black text-[#1f3b32] dark:text-white tracking-tight">
                تسجيل الدخول
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                سجّل الدخول إلى حسابك للمتابعة
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#D82028]/10 dark:bg-rose-950/60 border border-[#D82028]/30 dark:border-rose-800 text-xs font-bold text-[#b91c22] dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#D82028] dark:text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email / Username */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#2c4f44] dark:text-slate-300">
                  البريد الإلكتروني أو اسم المستخدم
                </label>
                <input
                  required
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="أدخل بريدك الإلكتروني"
                  dir="ltr"
                  className="w-full h-11 rounded-full bg-white dark:bg-[#0a100e] border border-[#50907C]/30 dark:border-[#50907C]/35 px-4 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#50907C] dark:focus:border-[#74bda5] focus:outline-none focus:ring-3 focus:ring-[#50907C]/20 transition text-left"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#2c4f44] dark:text-slate-300">
                  كلمة المرور
                </label>
                <div className="flex items-center h-11 rounded-full bg-white dark:bg-[#0a100e] border border-[#50907C]/30 dark:border-[#50907C]/35 px-4 focus-within:border-[#50907C] dark:focus-within:border-[#74bda5] focus-within:ring-3 focus-within:ring-[#50907C]/20 transition">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="أدخل كلمة المرور"
                    dir="ltr"
                    className="w-full bg-transparent border-0 outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="p-1 text-slate-400 hover:text-[#3f7664] dark:hover:text-[#74bda5] transition cursor-pointer shrink-0"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Forgot Password Link */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-[#3f7664] dark:text-[#74bda5] hover:text-[#D82028] dark:hover:text-[#f87171] hover:underline transition cursor-pointer"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>

              {/* Primary Login Button + Optional Quick Accounts Drawer (only before backend is connected) */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-full bg-gradient-to-l from-[#3b7260] to-[#50907C] hover:from-[#316050] hover:to-[#447e6c] active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-[#50907C]/25 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري التحقق من البيانات...</span>
                    </>
                  ) : (
                    <span>تسجيل الدخول</span>
                  )}
                </button>

                {API_CONFIG.useMock && (
                  <button
                    type="button"
                    onClick={() => setShowAccountsDrawer((v) => !v)}
                    className="w-full h-10 rounded-full border border-[#50907C]/35 dark:border-[#50907C]/40 bg-white dark:bg-[#0f1715] hover:bg-[#eff7f4] dark:hover:bg-[#172621] text-[#2c4f44] dark:text-slate-200 font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#50907C] dark:text-[#74bda5]" />
                    <span>اختيار حساب من قائمة الأقسام ({ROLE_LABELS[selectedRole]})</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#50907C]/70 transition-transform duration-200 ${
                        showAccountsDrawer ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>
            </form>

            {/* Quick Staff Accounts List (auto-hidden when NEXT_PUBLIC_USE_MOCK=false) */}
            {API_CONFIG.useMock && showAccountsDrawer && (
              <div className="mt-3 p-2.5 rounded-2xl bg-[#f4f9f7] dark:bg-[#0a100e] border border-[#50907C]/20 dark:border-[#50907C]/25 grid grid-cols-2 gap-1.5 text-right">
                {DEMO_USERS.map((u) => {
                  const active = selectedRole === u.role;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        handleSelectQuickAccount(u.role);
                        setShowAccountsDrawer(false);
                      }}
                      className={`px-3 py-2 rounded-xl text-right transition cursor-pointer ${
                        active
                          ? "bg-[#3f7664] text-white shadow-xs"
                          : "bg-white dark:bg-[#131f1c] hover:bg-[#e5f2ed] dark:hover:bg-[#1c2e29] text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <p className="text-[11px] font-bold truncate">{ROLE_LABELS[u.role]}</p>
                      <p
                        className={`text-[10px] truncate ${
                          active ? "text-[#d6eee6]" : "text-slate-400"
                        }`}
                      >
                        {u.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bottom Support Line with Logo Crimson Hotline Accent */}
            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
              تواجه مشكلة في الدخول؟{" "}
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-bold text-[#D82028] dark:text-[#f87171] hover:underline cursor-pointer"
              >
                الخط الساخن {state.settings.hotline}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
