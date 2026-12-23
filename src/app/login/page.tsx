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
  const [username, setUsername] = useState(ROLE_EMAILS.admin);
  const [password, setPassword] = useState("••••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRolesDrawer, setShowRolesDrawer] = useState(false);

  const markAuthenticated = () => {
    try {
      window.sessionStorage.setItem("aman_his_auth", "1");
      window.localStorage.setItem("aman_his_auth", "1");
    } catch {
      // ignore
    }
  };

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setUsername(ROLE_EMAILS[role]);
    setErrorMsg(null);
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

    markAuthenticated();
    switchUserByRole(selectedRole);
    notify(
      "success",
      "مرحباً بك في نظام إدارة المستشفى",
      `${state.settings.nameAr} — ${ROLE_LABELS[selectedRole]}`
    );
    router.push(ROLE_HOME_ROUTE[selectedRole]);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-[#090d16] flex items-center justify-center p-4 sm:p-8 transition-colors duration-300">
      {/* Main Editorial Photographic 50/50 Split Card */}
      <main
        dir="ltr"
        className="relative w-full max-w-[1040px] min-h-[600px] grid grid-cols-1 lg:grid-cols-2 rounded-2xl bg-white dark:bg-slate-900 shadow-[0_24px_70px_-20px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.7)] overflow-hidden border border-slate-200/60 dark:border-slate-800"
      >
        {/* LEFT PANEL: Editorial Medical Photograph + Bottom-Up Teal Gradient Overlay + Tagline */}
        <div className="relative min-h-[300px] lg:min-h-[600px] overflow-hidden flex flex-col justify-end">
          {/* High-Res Stethoscope Editorial Photograph */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/login-medical-photo.jpg"
            alt="طبيب يحمل سماعة طبية — مستشفى أمان الحياة"
            className="absolute inset-0 w-full h-full object-cover object-[74%_center] select-none pointer-events-none"
          />

          {/* Smooth Bottom-Up Editorial Teal-Blue Fade (matching reference) */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f6b73] via-[#137c84]/75 via-32% to-transparent dark:from-[#0a3c42] dark:via-[#0d4d54]/80" />

          {/* Bottom Brand Lockup & Editorial Tagline */}
          <div dir="rtl" className="relative z-10 p-8 sm:p-10 text-white space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/95 p-1.5 shadow-md flex items-center justify-center shrink-0">
                <HospitalLogo variant="mark" className="w-full h-full" />
              </div>
              <div>
                <p className="text-lg font-black tracking-tight leading-tight">
                  {state.settings.nameAr}
                </p>
                <p className="text-[11px] font-semibold tracking-widest uppercase text-teal-100/90 font-mono">
                  {state.settings.nameEn}
                </p>
              </div>
            </div>

            <p className="text-sm text-white/90 leading-relaxed font-medium max-w-sm">
              رعاية طبية ذكية بلمسة واحدة:
              <br />
              ملفاتك الطبية، عياداتك، وإدارة مستشفاك في نظام واحد متكامل.
            </p>
          </div>
        </div>

        {/* RIGHT PANEL: Ultra-Minimalist Pure White Login Form (RTL) */}
        <div
          dir="rtl"
          className="relative bg-white dark:bg-slate-900 px-7 py-10 sm:px-14 lg:px-16 flex flex-col justify-center"
        >
          {/* Discreet Corner Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "الوضع الفاتح" : "الوضع الليلي"}
            title={isDark ? "الوضع الفاتح" : "الوضع الليلي"}
            className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="w-full max-w-[330px] mx-auto">
            {/* Small Crisp Brand Mark (matching reference) */}
            <div className="mb-5">
              <HospitalLogo variant="mark" className="w-11 h-11" />
            </div>

            {/* Clean Editorial Heading */}
            <div className="mb-7">
              <h1 className="text-2xl sm:text-[26px] font-black text-slate-900 dark:text-white tracking-tight">
                تسجيل الدخول
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-400 mt-1 font-medium">
                سجّل الدخول إلى حسابك للمتابعة
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email / Username */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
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
                  className="w-full h-11 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-4 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0f6b73] dark:focus:border-teal-400 focus:outline-none focus:ring-3 focus:ring-teal-500/15 transition text-left"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  كلمة المرور
                </label>
                <div className="flex items-center h-11 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-4 focus-within:border-[#0f6b73] dark:focus-within:border-teal-400 focus-within:ring-3 focus-within:ring-teal-500/15 transition">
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
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-teal-400 transition cursor-pointer shrink-0"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Forgot Password Link aligned like reference */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-[#0f6b73] dark:text-teal-400 hover:underline cursor-pointer"
                >
                  نسيت كلمة المرور؟
                </button>
              </div>

              {/* Primary Pill Button + Secondary Outlined Pill Button (matching reference 2-pill stack) */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-full bg-[#0f6b73] hover:bg-[#0d5b62] active:scale-[0.99] text-white font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري التحقق...</span>
                    </>
                  ) : (
                    <span>
                      {API_CONFIG.useMock
                        ? `تسجيل الدخول — ${ROLE_LABELS[selectedRole]}`
                        : "تسجيل الدخول"}
                    </span>
                  )}
                </button>

                {API_CONFIG.useMock && (
                  <button
                    type="button"
                    onClick={() => setShowRolesDrawer((v) => !v)}
                    className="w-full h-11 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#0f6b73] dark:text-teal-400" />
                    <span>تبديل الدور: {ROLE_LABELS[selectedRole]}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        showRolesDrawer ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>
            </form>

            {/* Expandable Compact Role Picker */}
            {API_CONFIG.useMock && showRolesDrawer && (
              <div className="mt-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-right">
                {DEMO_USERS.map((u) => {
                  const active = selectedRole === u.role;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        handleSelectRole(u.role);
                        setShowRolesDrawer(false);
                      }}
                      className={`px-3 py-2 rounded-xl text-right transition cursor-pointer ${
                        active
                          ? "bg-[#0f6b73] text-white"
                          : "bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <p className="text-[11px] font-bold truncate">{ROLE_LABELS[u.role]}</p>
                      <p
                        className={`text-[10px] truncate ${
                          active ? "text-teal-100" : "text-slate-400"
                        }`}
                      >
                        {u.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bottom Support Line (matching reference bottom text) */}
            <p className="mt-7 text-center text-xs text-slate-400 dark:text-slate-500">
              تواجه مشكلة في الدخول؟{" "}
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-bold text-[#0f6b73] dark:text-teal-400 hover:underline cursor-pointer"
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
