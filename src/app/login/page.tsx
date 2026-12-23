"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Moon,
  Phone,
  ShieldCheck,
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
    <div className="min-h-screen bg-white dark:bg-[#090e1a] flex flex-col justify-between transition-colors duration-300">
      {/* Ultra-Clean Top Utility Bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>{state.settings.address}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>الخط الساخن</span>
            <span className="font-mono font-extrabold text-teal-700 dark:text-teal-300">
              {state.settings.hotline}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "الوضع الفاتح" : "الوضع الليلي"}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-teal-700" />
            )}
            <span className="hidden sm:inline">{isDark ? "فاتح" : "ليلي"}</span>
          </button>
        </div>
      </header>

      {/* Main Seamless Two-Column Canvas with Hairline Divider */}
      <main className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-10 my-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-14">
          {/* Brand Showcase (Prominent Transparent Logo, Zero Box Clutter) */}
          <div className="flex-1 flex flex-col items-center text-center">
            <div className="dark:bg-white/95 dark:px-7 dark:py-5 dark:rounded-3xl dark:shadow-lg transition">
              <HospitalLogo
                variant="full"
                className="w-60 h-44 sm:w-72 sm:h-52 lg:w-[320px] lg:h-[235px]"
              />
            </div>

            <div className="mt-6 space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/70 text-[11px] font-bold text-teal-800 dark:text-teal-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>النظام الطبي والإداري المتكامل — HIS</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                بوابة موحدة وآمنة لإدارة العيادات والطوارئ والأقسام الداخلية والمعمل والأشعة والصيدلية والحسابات.
              </p>
            </div>
          </div>

          {/* Subtle Vertical Hairline Divider (Desktop Only) */}
          <div
            aria-hidden="true"
            className="hidden lg:block w-px h-80 bg-gradient-to-b from-transparent via-slate-200 dark:via-slate-800 to-transparent shrink-0"
          />

          {/* Seamless Minimal Login Form (No Background Card Behind Form) */}
          <div className="w-full max-w-[390px] flex-1">
            <div className="mb-7 text-center lg:text-right">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                تسجيل الدخول
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                أدخل بيانات حسابك للوصول إلى لوحة العمل
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 px-1">
                  البريد الإلكتروني أو اسم المستخدم
                </label>
                <div className="flex items-center rounded-2xl bg-slate-50/70 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-500/10 transition px-3.5 h-12">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    required
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin@aman-elhayat.eg"
                    dir="ltr"
                    className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 text-left"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    كلمة المرور
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
                <div className="flex items-center rounded-2xl bg-slate-50/70 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-500/10 transition px-3.5 h-12">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 px-3 text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="p-1 text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 transition cursor-pointer shrink-0"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5 px-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-600 dark:text-slate-400">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rememberMe}
                    onClick={() => setRememberMe((v) => !v)}
                    className={`w-4 h-4 rounded-[5px] flex items-center justify-center border transition cursor-pointer ${
                      rememberMe
                        ? "bg-teal-600 border-teal-600 text-white"
                        : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    }`}
                  >
                    {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span className="font-medium">إبقائي مسجلاً للدخول</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 mt-2 rounded-2xl bg-gradient-to-l from-teal-500 via-teal-600 to-emerald-700 hover:from-teal-500 hover:to-teal-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-lg shadow-teal-600/20 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التحقق...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {API_CONFIG.useMock
                        ? `دخول — ${ROLE_LABELS[selectedRole]}`
                        : "تسجيل الدخول"}
                    </span>
                    <ArrowLeft className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Clean Collapsible Demo Role Switcher */}
            {API_CONFIG.useMock && (
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 text-center">
                <button
                  type="button"
                  onClick={() => setShowRolesDrawer((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>تبديل الدور التجريبي:</span>
                  <span className="font-extrabold text-teal-700 dark:text-teal-400">
                    {ROLE_LABELS[selectedRole]}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      showRolesDrawer ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showRolesDrawer && (
                  <div className="mt-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-right">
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
                              ? "bg-teal-600 text-white shadow-xs"
                              : "bg-white dark:bg-slate-950/70 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          <p className="text-[11px] font-extrabold truncate">
                            {ROLE_LABELS[u.role]}
                          </p>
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
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 pb-5 pt-4 border-t border-slate-100 dark:border-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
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
