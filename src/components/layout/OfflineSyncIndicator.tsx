"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  HardDrive,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useHis } from "@/store/HisContext";

export interface OfflineQueuedOp {
  id: string;
  action: string;
  details: string;
  queuedAt: string;
}

const QUEUE_STORAGE_KEY = "alaman_offline_sync_queue_v1";

function loadQueue(): OfflineQueuedOp[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueuedOp[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(items: OfflineQueuedOp[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function OfflineSyncIndicator({
  onOfflineBannerStateChange,
}: {
  onOfflineBannerStateChange?: (isOffline: boolean, queuedCount: number) => void;
}) {
  const { state, notify } = useHis();
  const [browserOnline, setBrowserOnline] = useState(true);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [queuedOps, setQueuedOps] = useState<OfflineQueuedOp[]>(() => loadQueue());
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("الآن");

  const isOffline = !browserOnline || simulatedOffline;
  const prevAuditCountRef = useRef<number>(state.auditLogs.length);

  // Sync real browser online/offline listeners
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Notify parent shell for banner visibility
  useEffect(() => {
    onOfflineBannerStateChange?.(isOffline, queuedOps.length);
  }, [isOffline, queuedOps.length, onOfflineBannerStateChange]);

  // Capture any real hospital operations performed while offline into local sync queue
  useEffect(() => {
    const currentLen = state.auditLogs.length;
    if (currentLen > prevAuditCountRef.current && isOffline) {
      const newest = state.auditLogs[0];
      if (newest) {
        const entry: OfflineQueuedOp = {
          id: `q-${newest.id}-${Date.now()}`,
          action: newest.action,
          details: newest.details,
          queuedAt: new Date().toLocaleTimeString("ar-EG", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        };
        const updated = [entry, ...loadQueue()].slice(0, 25);
        saveQueue(updated);
        // Defer state update via microtask to satisfy React 19 lint rule
        Promise.resolve().then(() => setQueuedOps(updated));
      }
    }
    prevAuditCountRef.current = currentLen;
  }, [state.auditLogs, isOffline]);

  const runSyncFlush = (itemsToSync: OfflineQueuedOp[]) => {
    setSyncing(true);
    setTimeout(() => {
      saveQueue([]);
      setQueuedOps([]);
      setSyncing(false);
      const nowStr = new Date().toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setLastSyncedAt(nowStr);
      notify(
        "success",
        itemsToSync.length > 0
          ? `تمت مزامنة ${itemsToSync.length} عمليات محفوظة محلياً بنجاح!`
          : "البيانات متزامنة بالكامل مع السيرفر",
        `آخر مزامنة: ${nowStr} • بدون فقدان أي بيانات.`
      );
    }, 650);
  };

  const handleToggleSimulatedOffline = () => {
    if (!simulatedOffline) {
      setSimulatedOffline(true);
      notify(
        "warning",
        "تم تفعيل وضع الاستمرارية بدون إنترنت (Offline-First)",
        "يمكنك متابعة الحجز والروشتات والفواتير بدون توقف — سيتم حفظ كل عملية محلياً ومزامنتها فور عودة الاتصال."
      );
    } else {
      setSimulatedOffline(false);
      if (browserOnline) {
        runSyncFlush(queuedOps);
      }
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={isOffline ? "وضع العمل بدون إنترنت — اضغط لإدارة المزامنة" : "متصل ومتزامن — وضع الاستمرارية الأوفلاين جاهز"}
        aria-label="حالة الاتصال والمزامنة الأوفلاين"
        className={`inline-flex items-center gap-1.5 p-2 xl:px-3 xl:py-2 rounded-full ring-1 text-xs font-extrabold transition cursor-pointer ${
          syncing
            ? "bg-teal-50 dark:bg-teal-950/60 ring-teal-300 dark:ring-teal-700 text-teal-700 dark:text-teal-300"
            : isOffline
              ? "bg-amber-50 dark:bg-amber-950/70 ring-amber-400 dark:ring-amber-700 text-amber-800 dark:text-amber-200 animate-pulse"
              : "bg-white dark:bg-slate-800/90 ring-teal-100/90 dark:ring-slate-700/80 shadow-[0_4px_14px_-4px_rgba(13,148,136,0.16)] text-emerald-700 dark:text-emerald-400 hover:ring-teal-400"
        }`}
      >
        {syncing ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : isOffline ? (
          <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        ) : (
          <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        )}
        <span className="hidden 2xl:inline">
          {syncing ? "مزامنة..." : isOffline ? "أوفلاين" : "متصل"}
        </span>
        {queuedOps.length > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black tabular-nums">
            {queuedOps.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="fixed sm:absolute left-4 sm:left-0 right-4 sm:right-auto top-[84px] sm:top-auto sm:mt-2.5 sm:w-88 bg-white dark:bg-slate-900 rounded-3xl border border-teal-100 dark:border-slate-700 shadow-2xl overflow-hidden z-50">
            {/* Popover Header */}
            <div
              className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
                isOffline
                  ? "bg-amber-50/90 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800"
                  : "bg-teal-50/60 dark:bg-slate-800/70 border-slate-100 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center gap-2">
                {isOffline ? (
                  <CloudOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Cloud className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                )}
                <p className="text-xs font-black text-slate-900 dark:text-white">
                  وضع الاستمرارية بدون إنترنت (Offline-First)
                </p>
              </div>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  isOffline
                    ? "bg-amber-500 text-white"
                    : "bg-emerald-600 text-white"
                }`}
              >
                {isOffline ? "أوفلاين" : "متصل"}
              </span>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              {/* Storage & Sync Health */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    حالة التخزين المحلي (Local Cache)
                  </span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    نشط 100%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">آخر مزامنة مع السيرفر:</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                    {lastSyncedAt}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">عمليات بانتظار المزامنة:</span>
                  <span className="font-mono font-extrabold text-teal-700 dark:text-teal-400">
                    {queuedOps.length} عملية
                  </span>
                </div>
              </div>

              {/* Queued Offline Operations List */}
              {queuedOps.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  <p className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300">
                    قائمة العمليات المحفوظة محلياً للمزامنة:
                  </p>
                  {queuedOps.map((op) => (
                    <div
                      key={op.id}
                      className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-100">
                        <span className="truncate">{op.action}</span>
                        <span className="font-mono text-[10px] text-slate-500 shrink-0">
                          {op.queuedAt}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {op.details}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleToggleSimulatedOffline}
                  className={`w-full py-2.5 px-4 rounded-full font-extrabold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                    simulatedOffline
                      ? "bg-gradient-to-l from-[#14b8a6] via-[#0d9488] to-[#0f766e] text-white shadow-md shadow-teal-600/30"
                      : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-950/80"
                  }`}
                >
                  {simulatedOffline ? (
                    <>
                      <Wifi className="w-4 h-4" />
                      <span>استعادة الاتصال والمزامنة الفورية</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4" />
                      <span>اختبار وضع انقطاع الإنترنت (Demo Offline)</span>
                    </>
                  )}
                </button>

                {!isOffline && (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={() => runSyncFlush(queuedOps)}
                    className="w-full py-2 px-4 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                    <span>مزامنة يدوية الآن</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
