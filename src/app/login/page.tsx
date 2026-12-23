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

    switchUserByRole(selectedRole);
    notify(
      "success",
      "مرحباً بك في نظام إدارة المستشفى",
      `${state.settings.nameAr} — ${ROLE_LABELS[selectedRole]}`
    );
    router.push(ROLE_HOME_ROUTE[selectedRole]);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#edf5f4] dark:bg-[#0b1120] flex flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-8 transition-colors duration-300">
      {/* Soft diffused outer ambient glow behind card */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[920px] h-[560px] rounded-[60px] bg-teal-300/25 dark:bg-teal-600/15 blur-3xl" />
      </div>

      {/* Minimal Floating Top Controls */}
      <div className="relative z-20 w-full max-w-[980px] flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2.5">
          <HospitalLogo variant="mark" className="w-8 h-8" />
          <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
            {state.settings.nameAr}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-sm text-[11px] font-bold text-slate-600 dark:text-slate-300 shadow-[0_4px_16px_-4px_rgba(13,148,136,0.18)]">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-[0_4px_16px_-4px_rgba(13,148,136,0.18)] text-xs font-bold transition cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#0f766e]" />
            )}
            <span className="hidden sm:inline">{isDark ? "فاتح" : "ليلي"}</span>
          </button>
        </div>
      </div>

      {/* Main Signature Cloud-Wave Card */}
      <main className="relative z-10 w-full max-w-[980px] rounded-[28px] bg-white dark:bg-[#0f172a] shadow-[0_30px_80px_-15px_rgba(13,148,136,0.22)] dark:shadow-[0_30px_80px_-15px_rgba(0,0,0,0.65)] overflow-hidden transition-colors duration-300">
        {/* Desktop Full-Card Cloud-Wave Artwork Layer (Left Side = Welcome Panel in RTL) */}
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none select-none"
        >
          <defs>
            {/* Primary medical teal-to-emerald brand gradient */}
            <linearGradient id="cloudBrandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0f766e" />
              <stop offset="50%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>

            {/* Luminous aqua-cyan upper highlight glow */}
            <radialGradient id="topGlow" cx="18%" cy="6%" r="36%">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
            </radialGradient>

            {/* Deep emerald-teal lower accent glow */}
            <radialGradient id="bottomGlow" cx="14%" cy="95%" r="38%">
              <stop offset="0%" stopColor="#115e59" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
            </radialGradient>

            {/* Soft 3D paper-cut cloud shadow */}
            <filter id="cloudShadow" x="-10%" y="-10%" width="125%" height="125%">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="11"
                floodColor="#042f2e"
                floodOpacity={isDark ? "0.5" : "0.2"}
              />
            </filter>
          </defs>

          {/* Teal brand sky backdrop covering the left half + overlap */}
          <rect x="0" y="0" width="660" height="600" fill="url(#cloudBrandGrad)" />
          <rect x="0" y="0" width="660" height="600" fill="url(#topGlow)" />
          <rect x="0" y="0" width="660" height="600" fill="url(#bottomGlow)" />

          {/* Subtle back cloud layer for soft depth */}
          <path
            d="M 615 0
               C 580 12, 548 16, 518 42
               C 482 32, 434 52, 408 86
               C 365 78, 315 104, 286 138
               C 235 128, 178 148, 145 170
               C 96 150, 42 152, 0 124
               L 0 412
               C 48 408, 92 424, 134 454
               C 186 442, 240 462, 276 492
               C 325 480, 382 498, 422 528
               C 472 518, 526 538, 566 566
               C 602 560, 636 572, 668 600
               L 1000 600 L 1000 0 Z"
            fill={isDark ? "#042f2e" : "#ffffff"}
            fillOpacity={isDark ? "0.4" : "0.24"}
          />

          {/* Main foreground fluffy white (or dark-surface) cloud canvas */}
          <path
            d="M 590 0
               C 562 20, 524 22, 496 48
               C 462 34, 412 56, 388 92
               C 344 82, 294 112, 266 148
               C 214 134, 154 156, 118 176
               C 74 154, 34 148, 0 116
               L 0 398
               C 46 392, 88 416, 122 444
               C 174 428, 228 450, 262 482
               C 314 468, 370 488, 408 518
               C 456 504, 512 526, 548 556
               C 586 550, 616 566, 646 600
               L 1000 600 L 1000 0 Z"
            fill={isDark ? "#0f172a" : "#ffffff"}
            filter="url(#cloudShadow)"
          />
        </svg>

        {/* Mobile/Tablet Top Brand Teal Cloud Wave Banner */}
        <div className="lg:hidden relative overflow-hidden bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#14b8a6] px-6 pt-8 pb-14 text-center text-white">
          <div className="relative z-10 flex flex-col items-center">
            <div className="p-2.5 rounded-2xl bg-white/95 shadow-lg mb-3">
              <HospitalLogo variant="mark" className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black tracking-tight">أهلاً بعودتك!</h2>
            <p className="text-xs text-teal-50/95 mt-1.5 max-w-xs leading-relaxed">
              النظام الإلكتروني الموحد لإدارة {state.settings.nameAr}
            </p>
          </div>

          {/* Fluffy white cloud bottom edge */}
          <svg
            viewBox="0 0 600 72"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute bottom-0 left-0 w-full h-11 pointer-events-none"
          >
            <path
              d="M0 44 C55 18, 115 24, 165 44 C215 16, 285 12, 340 40 C395 14, 468 18, 520 42 C552 28, 578 30, 600 40 L600 72 L0 72 Z"
              fill={isDark ? "#0f172a" : "#ffffff"}
            />
          </svg>
        </div>

        {/* Two-Column Content Grid */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 min-h-[540px] lg:min-h-[580px]">
          {/* Right Column (in RTL): Clean Minimal Login Form */}
          <div className="lg:col-span-6 flex flex-col justify-center px-7 py-8 sm:px-12 lg:px-14 lg:py-12">
            <div className="w-full max-w-[360px] mx-auto">
              {/* Heading */}
              <div className="text-center mb-8">
                <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  مرحباً بك!
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                  سجّل الدخول إلى حسابك
                </p>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="mb-5 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Pill Input: Email / Username */}
                <div className="relative group">
                  <div className="flex items-center rounded-full bg-white dark:bg-slate-800/90 shadow-[0_10px_28px_-6px_rgba(13,148,136,0.18)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] ring-1 ring-teal-100/90 dark:ring-slate-700/80 focus-within:ring-2 focus-within:ring-[#0d9488]/60 focus-within:shadow-[0_12px_32px_-6px_rgba(13,148,136,0.28)] transition-all duration-200 px-4 h-[52px]">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white shadow-[0_4px_12px_rgba(13,148,136,0.38)] shrink-0">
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
                      className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3 text-left"
                    />
                  </div>
                </div>

                {/* Pill Input: Password */}
                <div className="relative group">
                  <div className="flex items-center rounded-full bg-white dark:bg-slate-800/90 shadow-[0_10px_28px_-6px_rgba(13,148,136,0.18)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] ring-1 ring-teal-100/90 dark:ring-slate-700/80 focus-within:ring-2 focus-within:ring-[#0d9488]/60 focus-within:shadow-[0_12px_32px_-6px_rgba(13,148,136,0.28)] transition-all duration-200 px-4 h-[52px]">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-[#14b8a6] to-[#0f766e] text-white shadow-[0_4px_12px_rgba(13,148,136,0.38)] shrink-0">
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
                      className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3 text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      className="p-1.5 text-[#0f766e] dark:text-teal-400 hover:text-[#115e59] dark:hover:text-teal-300 transition cursor-pointer shrink-0"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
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
                          ? "bg-[#0d9488] border-[#0d9488] text-white shadow-xs"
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
                    className="text-slate-400 dark:text-slate-400 hover:text-[#0f766e] dark:hover:text-teal-400 font-medium transition cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>

                {/* Pill Gradient Submit Button */}
                <div className="pt-3 flex justify-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-w-[200px] w-full sm:w-auto px-10 h-12 rounded-full bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] hover:from-[#2dd4bf] hover:via-[#14b8a6] hover:to-[#0d9488] active:scale-[0.98] text-white font-extrabold text-sm tracking-wide shadow-[0_12px_28px_-6px_rgba(13,148,136,0.52)] hover:shadow-[0_16px_32px_-6px_rgba(13,148,136,0.62)] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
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

              {/* Subtle Bottom Row: Demo Role Switcher */}
              {API_CONFIG.useMock ? (
                <div className="mt-7 text-center">
                  <button
                    type="button"
                    onClick={() => setShowRolesDrawer((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-400 hover:text-[#0f766e] dark:hover:text-teal-400 transition cursor-pointer"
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
                    <div className="mt-3 p-3 rounded-2xl bg-[#f0f9f8] dark:bg-slate-800/70 border border-teal-100 dark:border-slate-700/80 grid grid-cols-2 gap-1.5 text-right">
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
                                : "bg-white dark:bg-slate-900/70 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                            }`}
                          >
                            <p className="text-[11px] font-extrabold truncate">
                              {ROLE_LABELS[u.role]}
                            </p>
                            <p
                              className={`text-[10px] truncate ${
                                active
                                  ? "text-teal-50"
                                  : "text-slate-400 dark:text-slate-400"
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
              ) : (
                <p className="mt-7 text-center text-xs text-slate-400 dark:text-slate-500">
                  تواجه مشكلة في الدخول؟{" "}
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="font-bold text-[#0f766e] dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    تواصل مع الدعم الفني
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Left Column (in RTL): Cloud-Framed Welcome Content (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col items-center justify-center text-center px-12 py-12">
            <div className="max-w-[330px] flex flex-col items-center">
              <div className="mb-3.5 p-2.5 rounded-2xl bg-white shadow-[0_10px_30px_-8px_rgba(13,148,136,0.2)] border border-teal-50/90">
                <HospitalLogo variant="full" className="w-32 h-22" />
              </div>

              <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                أهلاً بعودتك!
              </h2>

              <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400 leading-7 font-medium">
                منصة {state.settings.nameAr} الرقمية الموحدة لإدارة العيادات والطوارئ والأقسام
                الداخلية والمعمل والأشعة والصيدلية بدقة وأمان.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 text-[#0f766e] dark:text-teal-300 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>{API_CONFIG.useMock ? "نسخة العرض التفاعلية" : "النظام الآمن — HIS"}</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 w-full max-w-[980px] mt-5 px-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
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
