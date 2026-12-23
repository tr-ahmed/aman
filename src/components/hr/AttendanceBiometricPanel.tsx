"use client";

import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Fingerprint,
  LogIn,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Upload,
  Wifi,
} from "lucide-react";
import { useHis } from "@/store/HisContext";
import type { BiometricDevice } from "@/types/his";
import {
  Badge,
  Card,
  Modal,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from "@/components/ui/UiKit";

export function AttendanceBiometricPanel() {
  const {
    state,
    recordAttendancePunch,
    addBiometricDevice,
    syncBiometricDevice,
    importAttendanceRecords,
    notify,
  } = useHis();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState(state.staff[0]?.id ?? "");
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    name: "",
    brand: "ZKTeco" as BiometricDevice["brand"],
    ipAddress: "192.168.10.203",
    port: 4370,
    protocol: "TCP/IP (ZK ADMS)" as BiometricDevice["protocol"],
    location: "مدخل العيادات الخارجية",
    enrolledCount: state.staff.length,
  });

  const presentLogs = state.attendanceLogs.filter((l) => l.status === "present").length;
  const lateLogs = state.attendanceLogs.filter((l) => l.status === "late").length;
  const totalLateMins = state.attendanceLogs.reduce((s, l) => s + l.lateMinutes, 0);
  const totalOvertimeMins = state.attendanceLogs.reduce((s, l) => s + l.overtimeMinutes, 0);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: { employeeCode: string; date: string; checkIn?: string; checkOut?: string }[] = [];
      for (const line of lines) {
        const parts = line.split(/[,\t;]+/).map((p) => p.trim().replace(/^"|"$/g, ""));
        if (parts.length >= 2 && /EMP-\d+/i.test(parts[0])) {
          parsed.push({
            employeeCode: parts[0],
            date: parts[1]?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "2026-12-23",
            checkIn: parts[2] || "08:00",
            checkOut: parts[3] || undefined,
          });
        }
      }
      importAttendanceRecords(parsed);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const exportAttendanceCsv = () => {
    const header = ["الكود", "الموظف", "التاريخ", "الوردية", "الحضور", "الانصراف", "تأخير (د)", "إضافي (د)", "المصدر", "الجهاز", "الحالة"];
    const rows = state.attendanceLogs.map((l) => [
      l.employeeCode,
      l.staffName,
      l.date,
      l.shift,
      l.checkIn ?? "—",
      l.checkOut ?? "—",
      l.lateMinutes,
      l.overtimeMinutes,
      l.source === "biometric" ? "بصمة" : l.source === "csv_import" ? "ملف بصمة" : "يدوي",
      l.deviceName ?? "—",
      l.status === "late" ? "متأخر" : l.status === "present" ? "حاضر" : l.status,
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aman-his-attendance-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("success", "تم تصدير سجل الحضور والانصراف بصيغة Excel (CSV)");
  };

  return (
    <div className="space-y-5">
      {/* Quick Attendance Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">حركات حضور اليوم</p>
          <p className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {presentLogs + lateLogs}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">حالات تأخير (دقائق)</p>
          <p className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {lateLogs} <span className="text-xs font-normal">({totalLateMins} د)</span>
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">إجمالي الساعات الإضافية</p>
          <p className="text-2xl font-extrabold font-mono text-sky-600 dark:text-sky-400 mt-1">
            {totalOvertimeMins} <span className="text-xs font-normal">دقيقة</span>
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500">أجهزة البصمة المتصلة</p>
          <p className="text-2xl font-extrabold font-mono text-teal-700 dark:text-teal-400 mt-1">
            {state.biometricDevices.filter((d) => d.status === "online").length} /{" "}
            {state.biometricDevices.length}
          </p>
        </div>
      </div>

      {/* Biometric Devices Integration Panel */}
      <Card
        title="أجهزة البصمة المتصلة والربط المباشر (Biometric Terminals — ZKTeco / Hikvision)"
        subtitle="دعم الربط الشبكي المباشر عبر TCP/IP (ZK ADMS Push Protocol) أو استيراد ملفات البصمة CSV / DAT من الفلاشة"
        action={
          <div className="no-print flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,.dat"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={btnSecondary}
            >
              <Upload className="w-4 h-4 text-sky-600" />
              استيراد ملف بصمة (CSV/DAT)
            </button>
            <button type="button" onClick={() => setAddDeviceOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              إضافة جهاز بصمة
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {state.biometricDevices.map((dev) => (
            <div
              key={dev.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {dev.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{dev.location}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-300" dir="ltr">
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        {dev.ipAddress}:{dev.port}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        {dev.protocol}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge variant={dev.status === "online" ? "emerald" : "rose"}>
                  <span className="inline-flex items-center gap-1">
                    <Wifi className="w-3 h-3" />
                    {dev.status === "online" ? "متصل" : "غير متصل"}
                  </span>
                </Badge>
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500">
                  آخر مزامنة: <strong className="font-mono">{dev.lastSyncAt}</strong> • البصمات المسجلة:{" "}
                  <strong className="font-mono">{dev.enrolledCount}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => syncBiometricDevice(dev.id)}
                  className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold hover:bg-teal-700 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  سحب البصمات الآن (Sync)
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Direct Check-In / Check-Out Bar */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <Clock className="w-4 h-4 text-teal-600 shrink-0" />
          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
            تسجيل حركة سريعة:
          </span>
          <select
            value={selectedStaffId}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            className={`${inputCls} max-w-xs text-xs py-1.5`}
          >
            {state.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.employeeCode} — {s.name} ({s.shift})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => recordAttendancePunch(selectedStaffId, "in", "manual")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            تسجيل حضور (Check-In)
          </button>
          <button
            type="button"
            onClick={() => recordAttendancePunch(selectedStaffId, "out", "manual")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            تسجيل انصراف (Check-Out)
          </button>
        </div>
      </div>

      {/* Daily Attendance & Biometric Punches Ledger */}
      <Card
        title={`سجل حركات الحضور والانصراف (${state.attendanceLogs.length})`}
        subtitle="يحسب تلقائياً دقائق التأخير والوقت الإضافي وفقاً للوردية المسجلة لكل موظف"
        noPadding
        action={
          <div className="no-print flex items-center gap-2">
            <button type="button" onClick={exportAttendanceCsv} className={btnSecondary}>
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              تصدير Excel
            </button>
            <button type="button" onClick={() => window.print()} className={btnPrimary}>
              <Printer className="w-4 h-4" />
              طباعة الكشف (A4)
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="px-3 py-3">الكود / الموظف</th>
                <th className="px-3 py-3">التاريخ والوردية</th>
                <th className="px-3 py-3 text-center">وقت الحضور</th>
                <th className="px-3 py-3 text-center">وقت الانصراف</th>
                <th className="px-3 py-3 text-center">التأخير</th>
                <th className="px-3 py-3 text-center">الإضافي</th>
                <th className="px-3 py-3">المصدر / الجهاز</th>
                <th className="px-3 py-3 text-center">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.attendanceLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5">
                    <p className="font-bold text-slate-900 dark:text-slate-100">{log.staffName}</p>
                    <p className="text-[11px] font-mono text-slate-400">{log.employeeCode}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-mono text-slate-700 dark:text-slate-300" dir="ltr">{log.date}</p>
                    <p className="text-[11px] text-slate-500">{log.shift}</p>
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-extrabold text-emerald-700 dark:text-emerald-400" dir="ltr">
                    {log.checkIn ?? "—"}
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono font-extrabold text-indigo-700 dark:text-indigo-400" dir="ltr">
                    {log.checkOut ?? "—"}
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono">
                    {log.lateMinutes > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400 font-bold">{log.lateMinutes} د</span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono">
                    {log.overtimeMinutes > 0 ? (
                      <span className="text-sky-600 dark:text-sky-400 font-bold">+{log.overtimeMinutes} د</span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant={log.source === "biometric" ? "teal" : log.source === "csv_import" ? "sky" : "slate"}>
                      {log.deviceName ?? (log.source === "biometric" ? "بصمة" : "تسجيل يدوي")}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Badge variant={log.status === "present" ? "emerald" : log.status === "late" ? "amber" : "rose"}>
                      {log.status === "present" ? "منضبط" : log.status === "late" ? "متأخر" : "غائب"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Biometric Device Modal */}
      <Modal
        open={addDeviceOpen}
        onClose={() => setAddDeviceOpen(false)}
        title="ربط جهاز بصمة جديد (Biometric Terminal Setup)"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!deviceForm.name.trim() || !deviceForm.ipAddress.trim()) return;
            addBiometricDevice({
              ...deviceForm,
              port: Number(deviceForm.port) || 4370,
              enrolledCount: Number(deviceForm.enrolledCount) || state.staff.length,
            });
            setAddDeviceOpen(false);
            setDeviceForm({
              name: "",
              brand: "ZKTeco",
              ipAddress: "192.168.10.204",
              port: 4370,
              protocol: "TCP/IP (ZK ADMS)",
              location: "",
              enrolledCount: state.staff.length,
            });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>اسم الجهاز / نقطة الدخول *</label>
              <input
                required
                value={deviceForm.name}
                onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
                placeholder="مثال: ZKTeco SpeedFace V5L — مدخل العمليات"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>الشركة المصنعة</label>
              <select
                value={deviceForm.brand}
                onChange={(e) => setDeviceForm({ ...deviceForm, brand: e.target.value as BiometricDevice["brand"] })}
                className={inputCls}
              >
                <option value="ZKTeco">ZKTeco</option>
                <option value="Hikvision">Hikvision</option>
                <option value="Suprema">Suprema</option>
                <option value="Anviz">Anviz</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>بروتوكول الربط</label>
              <select
                value={deviceForm.protocol}
                onChange={(e) => setDeviceForm({ ...deviceForm, protocol: e.target.value as BiometricDevice["protocol"] })}
                className={inputCls}
              >
                <option value="TCP/IP (ZK ADMS)">TCP/IP (ZK ADMS Push)</option>
                <option value="REST Webhook">REST API Webhook</option>
                <option value="CSV / USB Import">CSV / USB Flash Import</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>عنوان الشبكة (IP Address) *</label>
              <input
                required
                value={deviceForm.ipAddress}
                onChange={(e) => setDeviceForm({ ...deviceForm, ipAddress: e.target.value })}
                placeholder="192.168.10.203"
                className={`${inputCls} font-mono`}
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>المنفذ (Port)</label>
              <input
                type="number"
                value={deviceForm.port}
                onChange={(e) => setDeviceForm({ ...deviceForm, port: Number(e.target.value) })}
                className={`${inputCls} font-mono`}
                dir="ltr"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>الموقع داخل المستشفى</label>
              <input
                value={deviceForm.location}
                onChange={(e) => setDeviceForm({ ...deviceForm, location: e.target.value })}
                placeholder="مثال: مدخل العيادات — الدور الأول"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddDeviceOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>
              <CheckCircle2 className="w-4 h-4" />
              حفظ وربط الجهاز
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
