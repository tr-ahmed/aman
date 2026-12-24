"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export interface AdvancedFeatureFlags {
  cdssSafetyGuard: boolean;
  news2SepsisRadar: boolean;
  commandCenterTwin: boolean;
  zeroAppPatientPortal: boolean;
  revenueLeakageShield: boolean;
  offlineFirstSync: boolean;
  anatomyBodyMap: boolean;
  voiceDictation: boolean;
  dentalOdontogram: boolean;
  pacsAndIcuWaveforms: boolean;
  tvQueueDisplay: boolean;
  quickCommandPalette: boolean;
  radiologyModule: boolean;
}

export type FeatureFlagKey = keyof AdvancedFeatureFlags;

export interface FeatureMeta {
  key: FeatureFlagKey;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  whereUsedAr: string;
  href: string;
  tier: "pro" | "enterprise";
}

export const DEFAULT_FEATURE_FLAGS: AdvancedFeatureFlags = {
  cdssSafetyGuard: true,
  news2SepsisRadar: true,
  commandCenterTwin: true,
  zeroAppPatientPortal: true,
  revenueLeakageShield: true,
  offlineFirstSync: true,
  anatomyBodyMap: true,
  voiceDictation: true,
  dentalOdontogram: true,
  pacsAndIcuWaveforms: true,
  tvQueueDisplay: true,
  quickCommandPalette: true,
  radiologyModule: false,
};

export const ADVANCED_FEATURES_META: FeatureMeta[] = [
  {
    key: "cdssSafetyGuard",
    titleAr: "المساعد الطبي للسلامة الدوائية",
    titleEn: "Clinical Safety & Drug Interaction Guard (CDSS)",
    descriptionAr:
      "فحص لحظي لتعارض الأدوية والحساسية والأمراض المزمنة والحمل، مع بديل آمن بضغطة زر وحاسبة جرعات بالوزن (mg/kg).",
    whereUsedAr: "العيادات • الصيدلية",
    href: "/clinics",
    tier: "pro",
  },
  {
    key: "news2SepsisRadar",
    titleAr: "رادار التدهور المبكر للمرضى",
    titleEn: "Live NEWS2 & Sepsis-6 Early Warning Radar",
    descriptionAr:
      "حساب فوري لمقياس NEWS2 العالمي وqSOFA مع بروتوكول Sepsis-6 ونداء فريق الاستجابة السريعة (RRT).",
    whereUsedAr: "الفرز • الداخلي • العناية ICU",
    href: "/triage",
    tier: "enterprise",
  },
  {
    key: "commandCenterTwin",
    titleAr: "مركز القيادة الحي (التوأم الرقمي)",
    titleEn: "Hospital Command Center — Digital Twin",
    descriptionAr:
      "خريطة بصرية حية لجميع أدوار المستشفى والأسرة والعمليات ومؤشر الضغط التشغيلي واختناق الطوابير.",
    whereUsedAr: "القائمة الجانبية • مركز القيادة",
    href: "/command-center",
    tier: "enterprise",
  },
  {
    key: "zeroAppPatientPortal",
    titleAr: "بوابة المريض الذكية (QR & WhatsApp)",
    titleEn: "Zero-App Patient Digital Portal",
    descriptionAr:
      "بطاقة صحية رقمية بدون تطبيق لمتابعة الدور بالعيادة، نتائج المعمل والأشعة PDF، منبّه الجرعات، وتقييم الخدمة.",
    whereUsedAr: "الاستقبال • سجل المرضى",
    href: "/patients",
    tier: "pro",
  },
  {
    key: "revenueLeakageShield",
    titleAr: "التدقيق المالي ومراجعة التأمين",
    titleEn: "Billing Reconciliation & Insurance Audit",
    descriptionAr:
      "مراجعة ومطابقة آلية للفواتير التلقائية مع الخدمات المنفّذة، وتدقيق مطالبات شركات التأمين (ICD-10 والتغطية) قبل الإرسال.",
    whereUsedAr: "الخزنة والفواتير والتأمين",
    href: "/billing",
    tier: "enterprise",
  },
  {
    key: "radiologyModule",
    titleAr: "قسم الأشعة التشخيصية (RIS / PACS)",
    titleEn: "Radiology & Imaging Module (Optional)",
    descriptionAr:
      "إظهار أو إخفاء قسم الأشعة من القوائم بالكامل (مُعطّل افتراضياً حسب نشاط المركز الحالي ويمكن تفعيله بضغطة زر عند التوسع).",
    whereUsedAr: "القائمة الجانبية • الأشعة التشخيصية",
    href: "/radiology",
    tier: "pro",
  },
  {
    key: "offlineFirstSync",
    titleAr: "وضع العمل بدون إنترنت والمزامنة",
    titleEn: "Offline-First Resiliency & Sync Queue",
    descriptionAr:
      "استمرارية العمل عند انقطاع الشبكة مع حفظ العمليات محلياً ومزامنتها تلقائياً ووضع اختبار الانقطاع.",
    whereUsedAr: "الهيدر العلوي بجميع الشاشات",
    href: "/",
    tier: "pro",
  },
  {
    key: "anatomyBodyMap",
    titleAr: "خريطة الألم التشريحية التفاعلية",
    titleEn: "Interactive Anatomical Body Pain Map",
    descriptionAr:
      "تحديد موضع الألم بصرياً على جسم الإنسان (أمامي وخلفي) وإدراجه تلقائياً في الفحص الإكلينيكي للطبيب.",
    whereUsedAr: "العيادات والملف الطبي (EMR)",
    href: "/clinics",
    tier: "pro",
  },
  {
    key: "voiceDictation",
    titleAr: "الإملاء الصوتي الطبي الذكي",
    titleEn: "Hands-Free Arabic & English Voice Dictation",
    descriptionAr:
      "كتابة شكوى المريض والفحص الإكلينيكي بالصوت مباشرة باللغتين العربية والإنجليزية لتوفير وقت الطبيب.",
    whereUsedAr: "العيادات والملف الطبي (EMR)",
    href: "/clinics",
    tier: "pro",
  },
  {
    key: "dentalOdontogram",
    titleAr: "مخطط الأسنان التفاعلي (FDI 32)",
    titleEn: "Interactive Dental Odontogram Chart",
    descriptionAr:
      "توثيق حالة كل سن (تسوس، حشو، طربوش، عصب، زراعة) بصرياً مع ربطها بملف المريض الموحد.",
    whereUsedAr: "عيادة الأسنان • سجل المرضى",
    href: "/clinics",
    tier: "pro",
  },
  {
    key: "pacsAndIcuWaveforms",
    titleAr: "عارض الأشعة وموجات العناية الحية",
    titleEn: "Embedded PACS Viewer & Live ICU Waveforms",
    descriptionAr:
      "عارض صور أشعة تفاعلي (تكبير/تباين/قلب) مع موجات تخطيط قلب وأكسجين حية لأسرة العناية المركزة.",
    whereUsedAr: "الأشعة (RIS) • العناية المركزة (ICU)",
    href: "/icu",
    tier: "enterprise",
  },
  {
    key: "tvQueueDisplay",
    titleAr: "شاشة نداء الأدوار الذكية (TV)",
    titleEn: "Smart Waiting-Room TV Queue Display",
    descriptionAr:
      "شاشة عرض مخصصة لصالات الانتظار تعرض الدور الحالي والتالي لكل عيادة مع تحديث لحظي فوري.",
    whereUsedAr: "القائمة الجانبية • الاستقبال",
    href: "/queue-display",
    tier: "pro",
  },
  {
    key: "quickCommandPalette",
    titleAr: "محرك الأوامر والانتقال السريع (Ctrl+K)",
    titleEn: "Hospital-Wide Quick Command Palette",
    descriptionAr:
      "بحث فوري وانتقال سريع لأي قسم أو مريض أو إجراء طبي من أي مكان في النظام عبر اختصار Ctrl+K.",
    whereUsedAr: "الهيدر العلوي بجميع الشاشات",
    href: "/",
    tier: "pro",
  },
];

const FLAGS_STORAGE_KEY = "alaman_advanced_feature_flags_v1";
const FLAGS_EVENT = "alaman-feature-flags-change";

let cachedRaw: string | null = null;
let cachedParsed: AdvancedFeatureFlags = DEFAULT_FEATURE_FLAGS;

function getClientSnapshot(): AdvancedFeatureFlags {
  try {
    const raw = localStorage.getItem(FLAGS_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_FEATURE_FLAGS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<AdvancedFeatureFlags>;
    cachedParsed = { ...DEFAULT_FEATURE_FLAGS, ...parsed };
    return cachedParsed;
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
}

function getServerSnapshot(): AdvancedFeatureFlags {
  return DEFAULT_FEATURE_FLAGS;
}

function subscribe(listener: () => void) {
  window.addEventListener(FLAGS_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(FLAGS_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

function writeFlags(next: AdvancedFeatureFlags) {
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    localStorage.setItem(FLAGS_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(FLAGS_EVENT));
  } catch {
    // ignore storage errors
  }
}

interface FeatureFlagsContextValue {
  flags: AdvancedFeatureFlags;
  enabledCount: number;
  totalCount: number;
  toggleFlag: (key: FeatureFlagKey) => void;
  setFlag: (key: FeatureFlagKey, enabled: boolean) => void;
  applyPreset: (preset: "enterprise" | "pro" | "basic") => void;
}

const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(null);

export function FeatureFlagsProvider({ children }: { children: React.ReactNode }) {
  const flags = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const toggleFlag = useCallback((key: FeatureFlagKey) => {
    const current = getClientSnapshot();
    writeFlags({ ...current, [key]: !current[key] });
  }, []);

  const setFlag = useCallback((key: FeatureFlagKey, enabled: boolean) => {
    const current = getClientSnapshot();
    writeFlags({ ...current, [key]: enabled });
  }, []);

  const applyPreset = useCallback((preset: "enterprise" | "pro" | "basic") => {
    if (preset === "enterprise") {
      writeFlags({ ...DEFAULT_FEATURE_FLAGS });
    } else if (preset === "pro") {
      writeFlags({
        cdssSafetyGuard: true,
        news2SepsisRadar: false,
        commandCenterTwin: false,
        zeroAppPatientPortal: true,
        revenueLeakageShield: false,
        offlineFirstSync: true,
        anatomyBodyMap: true,
        voiceDictation: true,
        dentalOdontogram: true,
        pacsAndIcuWaveforms: false,
        tvQueueDisplay: true,
        quickCommandPalette: true,
        radiologyModule: false,
      });
    } else {
      writeFlags({
        cdssSafetyGuard: false,
        news2SepsisRadar: false,
        commandCenterTwin: false,
        zeroAppPatientPortal: false,
        revenueLeakageShield: false,
        offlineFirstSync: false,
        anatomyBodyMap: false,
        voiceDictation: false,
        dentalOdontogram: false,
        pacsAndIcuWaveforms: false,
        tvQueueDisplay: false,
        quickCommandPalette: false,
        radiologyModule: false,
      });
    }
  }, []);

  const enabledCount = Object.values(flags).filter(Boolean).length;
  const totalCount = ADVANCED_FEATURES_META.length;

  return (
    <FeatureFlagsContext.Provider
      value={{ flags, enabledCount, totalCount, toggleFlag, setFlag, applyPreset }}
    >
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags() {
  const ctx = useContext(FeatureFlagsContext);
  if (!ctx) {
    throw new Error("useFeatureFlags must be used within FeatureFlagsProvider");
  }
  return ctx;
}
