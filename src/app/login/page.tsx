"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Phone,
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
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRolesDrawer, setShowRolesDrawer] = useState(false);

  const markAuthenticated = () => {
    try {
      window.sessionStorage.setItem("aman_his_auth", "1");
      if (rememberMe) {
        window.localStorage.setItem("aman_his_auth", "1");
      } else {
        window.localStorage.removeItem("aman_his_auth");
      }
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
        setErrorMsg("تعذّر التحقق من بيانات الدخول.");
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
    <div className="min-h-screen bg-white dark:bg-[#0b1120] flex flex-col justify-between px-4 py-6 sm:px-8 transition-colors duration-300">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <HospitalLogo variant="mark" className="w-9 h-9" />
          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            {state.settings.nameAr}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Phone className="w-3.5 h-3.5 text-[#0d9488] dark:text-teal-400" />
            <span>الخط الساخن:</span>
            <span className="font-mono font-extrabold text-[#0f766e] dark:text-teal-300">
              {state.settings.hotline}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "التبديل للوضع الفاتح" : "التبديل للوضع الليلي"}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#0f766e]" />
            )}
            <span className="hidden sm:inline">{isDark ? "فاتح" : "ليلي"}</span>
          </button>
        </div>
      </header>

      {/* Clean Borderless Two-Column Login Layout (Zero Card Backdrop) */}
      <main className="w-full max-w-5xl mx-auto my-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Brand & Prominent Large Logo Column */}
          <div className="lg:col-span-6 flex flex-col items-center text-center">
            <div className="p-4 rounded-3xl dark:bg-white/95 dark:shadow-lg transition">
              <HospitalLogo
                variant="full"
                className="w-56 h-40 sm:w-72 sm:h-52 lg:w-80 lg:h-60"
              />
            </div>

            <h2 className="mt-5 text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {state.settings.nameAr}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 font-medium">
              {state.settings.address}
            </p>
          </div>

          {/* Clean Transparent Login Form Column (No Heavy Card Background) */}
          <div className="lg:col-span-6">
            <div className="w-full max-w-[380px] mx-auto">
              <div className="text-center lg:text-right mb-7">
                <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  مرحباً بك!
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                  سجّل الدخول إلى حسابك
                </p>
              </div>

              {errorMsg && (
                <div className="mb-5 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Pill Input: Email / Username */}
                <div className="flex items-center rounded-full bg-slate-50/80 dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#0d9488] transition-all duration-200 px-3.5 h-[52px]">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    required
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="البريد الإلكتروني أو اسم المستخدم"
                    aria-label="البريد الإلكتروني أو اسم المستخدم"
                    dir="ltr"
                    className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 px-3 text-left"
                  />
                </div>

                {/* Pill Input: Password */}
                <div className="flex items-center rounded-full bg-slate-50/80 dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-[#0d9488] transition-all duration-200 px-3.5 h-[52px]">
                  <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white shrink-0">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="كلمة المرور"
                    aria-label="كلمة المرور"
                    dir="ltr"
                    className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 px-3 text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="p-1.5 text-[#0f766e] dark:text-teal-400 hover:text-[#115e59] transition cursor-pointer shrink-0"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between px-2 pt-0.5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberMe}
                      onClick={() => setRememberMe((v) => !v)}
                      className={`w-4 h-4 rounded-[5px] flex items-center justify-center border transition cursor-pointer ${
                        rememberMe
                          ? "bg-[#0d9488] border-[#0d9488] text-white"
                          : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                      }`}
                    >
                      {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span className="font-medium">تذكرني</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-slate-400 hover:text-[#0f766e] dark:hover:text-teal-400 font-medium transition cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-full bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] hover:from-[#2dd4bf] hover:via-[#14b8a6] hover:to-[#0d9488] active:scale-[0.98] text-white font-extrabold text-sm tracking-wide shadow-[0_10px_24px_-6px_rgba(13,148,136,0.45)] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري التحقق...</span>
                      </>
                    ) : (
                      <span>
                        {API_CONFIG.useMock
                          ? `دخول — ${ROLE_LABELS[selectedRole]}`
                          : "تسجيل الدخول"}
                      </span>
                    )}
                  </button>
                </div>
              </form>

              {/* Demo Role Switcher */}
              {API_CONFIG.useMock && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setShowRolesDrawer((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#0f766e] dark:hover:text-teal-400 transition cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#0d9488] dark:text-teal-400" />
                    <span>تبديل الدور التجريبي؟</span>
                    <span className="font-bold text-[#0f766e] dark:text-teal-400">
                      {ROLE_LABELS[selectedRole]}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#0d9488] dark:text-teal-400 transition-transform duration-200 ${
                        showRolesDrawer ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showRolesDrawer && (
                    <div className="mt-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-right">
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
                                ? "bg-gradient-to-l from-[#14b8a6] to-[#0f766e] text-white shadow-sm"
                                : "bg-white dark:bg-slate-950/70 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <p className="text-[11px] font-extrabold truncate">
                              {ROLE_LABELS[u.role]}
                            </p>
                            <p
                              className={`text-[10px] truncate ${
                                active ? "text-teal-50" : "text-slate-400"
                              }`}
                            >
                              {u.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full max-w-5xl mx-auto pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
        <span>
          © 2026 {state.settings.nameAr} — {state.settings.nameEn}
        </span>
        <span className="font-mono">
          ترخيص وزارة الصحة: {state.settings.licenseNumber}
        </span>
      </footer>
    </div>
  );
}
