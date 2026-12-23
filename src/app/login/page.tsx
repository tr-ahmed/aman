"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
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
    <div className="min-h-screen bg-gradient-to-br from-[#d9ecff] via-[#e9f4fc] to-[#d9f2ee] dark:from-[#090d16] dark:via-[#0b1322] dark:to-[#090d16] flex flex-col justify-between px-4 py-6 sm:px-6 transition-colors duration-300">
      {/* Minimal Top Utility Bar */}
      <header className="w-full max-w-[960px] mx-auto flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>{state.settings.address}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-slate-900/90 border border-white/80 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300 shadow-xs backdrop-blur-xs">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-white/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-xs transition cursor-pointer"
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

      {/* Main Reference-Style Split Card (LTR grid so 3D Doctor on Left points directly at Right Form) */}
      <main className="w-full max-w-[960px] mx-auto my-auto py-5">
        <div
          dir="ltr"
          className="grid grid-cols-1 lg:grid-cols-2 rounded-[28px] bg-[#f9fafb] dark:bg-slate-900 shadow-[0_28px_70px_-18px_rgba(15,23,42,0.18)] dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.7)] overflow-hidden min-h-[560px]"
        >
          {/* LEFT PANEL: Pastel Mint-Blue Backdrop + Top-Left White Arc "HELLO!" + 3D Doctor Pointing Right */}
          <div className="relative min-h-[300px] lg:min-h-[560px] bg-gradient-to-tr from-[#97e2d6] via-[#89d6dd] to-[#7ec3eb] dark:from-[#0c3b3d] dark:via-[#0d4652] dark:to-[#134066] overflow-hidden flex flex-col justify-between">
            {/* Full-bleed 3D Doctor Illustration positioned so he points right at the form */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/login-doctor-3d.jpg"
              alt="طبيب يرحب بك لتسجيل الدخول"
              className="absolute inset-0 w-full h-full object-cover object-[78%_bottom] lg:object-[72%_bottom] select-none pointer-events-none dark:opacity-90"
            />

            {/* Signature Top-Left White Curved Quarter-Circle Arc with Greeting */}
            <div
              dir="rtl"
              className="relative z-10 w-[235px] sm:w-[255px] bg-white dark:bg-slate-900/95 rounded-br-[190px] pt-8 pb-12 pr-12 pl-6 text-right shadow-[0_12px_30px_-12px_rgba(15,23,42,0.12)]"
            >
              {/* Subtle Decorative Mint Ring in Top-Left Corner */}
              <div className="pointer-events-none absolute -top-5 -left-5 w-16 h-16 rounded-full border-[6px] border-teal-200/70 dark:border-teal-800/60" />

              <h2 className="text-3xl sm:text-[32px] font-black text-slate-900 dark:text-white tracking-tight leading-none">
                أهلاً بك<span className="text-teal-500">!</span>
              </h2>
              <p className="mt-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed max-w-[140px]">
                أدخل بياناتك للمتابعة
              </p>
            </div>

            {/* Subtle Decorative Bottom-Left Translucent Circle */}
            <div className="pointer-events-none absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-white/15 blur-[1px]" />
          </div>

          {/* RIGHT PANEL: Clean Crisp White/Off-White Login Form (RTL) */}
          <div
            dir="rtl"
            className="relative bg-[#f9fafb] dark:bg-slate-900 px-7 py-9 sm:px-12 lg:px-14 flex flex-col justify-center"
          >
            {/* Subtle Decorative Mint Ring in Top-Right Corner (matching reference) */}
            <div className="pointer-events-none absolute top-5 left-5 w-10 h-10 rounded-full border-[5px] border-teal-200/70 dark:border-teal-800/50" />
            <div className="pointer-events-none absolute top-14 left-12 w-3.5 h-3.5 rounded-full bg-teal-100/80 dark:bg-teal-900/50" />

            <div className="relative z-10 w-full max-w-[340px] mx-auto">
              {/* Centered Hospital Logo */}
              <div className="flex flex-col items-center mb-7">
                <div className="dark:bg-white/95 dark:px-4 dark:py-2.5 dark:rounded-2xl transition">
                  <HospitalLogo variant="full" className="w-40 h-26 sm:w-44 sm:h-28" />
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Username / Email */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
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
                    placeholder="admin@aman-elhayat.eg"
                    dir="ltr"
                    className="w-full h-11 rounded-xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-700 px-3.5 text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-3 focus:ring-teal-500/15 transition text-left shadow-2xs"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    كلمة المرور
                  </label>
                  <div
                    className={`flex items-center h-11 rounded-xl bg-white dark:bg-slate-950 border px-3.5 shadow-2xs transition ${
                      errorMsg
                        ? "border-rose-400 ring-3 ring-rose-500/15"
                        : "border-slate-200/90 dark:border-slate-700 focus-within:border-teal-500 focus-within:ring-3 focus-within:ring-teal-500/15"
                    }`}
                  >
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="••••••••"
                      dir="ltr"
                      className="w-full bg-transparent border-0 outline-none text-sm font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                      className="p-1 text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer shrink-0"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errorMsg && (
                    <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 pt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errorMsg}</span>
                    </p>
                  )}
                </div>

                {/* Centered Pill Submit Button (matching reference) */}
                <div className="pt-3 flex justify-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-w-[180px] px-9 h-11 rounded-full bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0284c7] hover:opacity-95 active:scale-[0.98] text-white font-extrabold text-sm shadow-[0_10px_24px_-6px_rgba(13,148,136,0.45)] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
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

              {/* Centered Links Below Button (matching reference) */}
              <div className="mt-6 text-center space-y-2.5">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  نسيت كلمة المرور؟
                </button>

                {API_CONFIG.useMock && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowRolesDrawer((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 transition cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>تبديل الدور التجريبي؟</span>
                      <span className="font-extrabold text-teal-600 dark:text-teal-400">
                        {ROLE_LABELS[selectedRole]}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          showRolesDrawer ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {showRolesDrawer && (
                      <div className="mt-3 p-2.5 rounded-2xl bg-white dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-right shadow-sm">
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
                                  : "bg-slate-50 dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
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
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full max-w-[960px] mx-auto pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-500">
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
