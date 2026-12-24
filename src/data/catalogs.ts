// Clinical Reference Catalogs: ICD-10, Lab Panels, Radiology Studies, Dosage Templates, Demo Roles & RBAC

import type { DemoUser, UserRole } from "@/types/his";

export const DEMO_USERS: DemoUser[] = [
  {
    id: "u-admin",
    name: "د. طارق المنصوري",
    title: "المدير العام للمستشفى",
    role: "admin",
  },
  {
    id: "u-reception",
    name: "أ. سارة محمود",
    title: "مشرفة الاستقبال والحجز",
    role: "reception",
    departmentId: "dept-rec",
  },
  {
    id: "u-nurse",
    name: "م. نهى عبد الرحمن",
    title: "رئيسة تمريض الفرز والعيادات",
    role: "nurse",
  },
  {
    id: "u-doctor",
    name: "د. أحمد الشافعي",
    title: "استشاري الباطنة العامة",
    role: "doctor",
    departmentId: "dept-im",
    doctorId: "st-doc-1",
  },
  {
    id: "u-er",
    name: "د. كريم حسام",
    title: "أخصائي طب الطوارئ",
    role: "emergency",
    departmentId: "dept-er",
    doctorId: "st-doc-6",
  },
  {
    id: "u-lab",
    name: "د. منى فؤاد",
    title: "استشاري الباثولوجيا الإكلينيكية (المعمل)",
    role: "lab",
    departmentId: "dept-lab",
  },
  {
    id: "u-rad",
    name: "د. شريف كامل",
    title: "استشاري الأشعة التشخيصية",
    role: "radiology",
    departmentId: "dept-rad",
  },
  {
    id: "u-pharm",
    name: "د. يارا نبيل",
    title: "مديرة الصيدلية الإكلينيكية",
    role: "pharmacy",
    departmentId: "dept-pharm",
  },
  {
    id: "u-cashier",
    name: "أ. عمرو جمال",
    title: "مسؤول الخزنة والفواتير",
    role: "cashier",
  },
  {
    id: "u-hr",
    name: "أ. هبة إبراهيم",
    title: "مديرة الموارد البشرية",
    role: "hr",
  },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "مدير النظام",
  reception: "الاستقبال والحجز",
  nurse: "التمريض والفرز",
  doctor: "طبيب عيادات",
  emergency: "طبيب طوارئ",
  lab: "المعمل (LIS)",
  radiology: "الأشعة (RIS)",
  pharmacy: "الصيدلية والمخازن",
  cashier: "الخزنة والحسابات",
  hr: "الموارد البشرية",
};

export const ROLE_EMAILS: Record<UserRole, string> = {
  admin: "admin@aman-elhayat.eg",
  reception: "reception@aman-elhayat.eg",
  nurse: "nursing@aman-elhayat.eg",
  doctor: "a.elshafei@aman-elhayat.eg",
  emergency: "er@aman-elhayat.eg",
  lab: "lab@aman-elhayat.eg",
  radiology: "radiology@aman-elhayat.eg",
  pharmacy: "pharmacy@aman-elhayat.eg",
  cashier: "billing@aman-elhayat.eg",
  hr: "hr@aman-elhayat.eg",
};

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  admin: "/",
  reception: "/reception",
  nurse: "/triage",
  doctor: "/clinics",
  emergency: "/emergency",
  lab: "/laboratory",
  radiology: "/radiology",
  pharmacy: "/pharmacy",
  cashier: "/billing",
  hr: "/hr",
};

export const ROLE_ALLOWED_ROUTES: Record<UserRole, string[]> = {
  admin: [
    "/",
    "/command-center",
    "/reception",
    "/queue-display",
    "/patients",
    "/triage",
    "/clinics",
    "/emergency",
    "/inpatient",
    "/icu",
    "/surgery",
    "/laboratory",
    "/radiology",
    "/pharmacy",
    "/blood-bank",
    "/inventory",
    "/assets",
    "/physiotherapy",
    "/billing",
    "/accounting",
    "/maintenance",
    "/hr",
    "/reports",
    "/admin-forms",
    "/users",
    "/audit",
    "/settings",
  ],
  reception: ["/", "/command-center", "/reception", "/queue-display", "/patients", "/physiotherapy", "/maintenance"],
  nurse: ["/", "/command-center", "/triage", "/inpatient", "/icu", "/patients", "/queue-display", "/blood-bank", "/inventory", "/maintenance"],
  doctor: [
    "/",
    "/command-center",
    "/clinics",
    "/patients",
    "/inpatient",
    "/icu",
    "/surgery",
    "/laboratory",
    "/radiology",
    "/blood-bank",
    "/physiotherapy",
    "/queue-display",
    "/maintenance",
  ],
  emergency: [
    "/",
    "/command-center",
    "/emergency",
    "/triage",
    "/patients",
    "/laboratory",
    "/radiology",
    "/blood-bank",
    "/inpatient",
    "/icu",
    "/surgery",
  ],
  lab: ["/", "/laboratory", "/blood-bank", "/patients"],
  radiology: ["/", "/radiology", "/assets", "/patients"],
  pharmacy: ["/", "/pharmacy", "/inventory", "/patients"],
  cashier: ["/", "/billing", "/accounting", "/inventory", "/patients", "/reports", "/maintenance"],
  hr: ["/", "/hr", "/assets", "/reports"],
};

export function canRoleAccessRoute(role: UserRole, pathname: string): boolean {
  if (role === "admin") return true;
  const allowed = ROLE_ALLOWED_ROUTES[role] ?? ["/"];
  if (pathname === "/") return allowed.includes("/");
  return allowed.some((r) => r !== "/" && pathname.startsWith(r));
}

export function findDrugAllergyConflict(
  patientAllergies: string[],
  drugBrand: string,
  drugGeneric = "",
  drugCategory = ""
): string | null {
  if (!patientAllergies.length) return null;
  const drugText = `${drugBrand} ${drugGeneric} ${drugCategory}`.toLowerCase();
  return (
    patientAllergies.find((allergy) => {
      const a = allergy.toLowerCase();
      if (drugText.includes(a)) return true;
      if (a.includes("penicillin") && (drugText.includes("amoxicillin") || drugText.includes("augmentin")))
        return true;
      if (
        (a.includes("nsaid") || a.includes("aspirin")) &&
        (drugText.includes("diclofenac") || drugText.includes("nsaid") || drugText.includes("cataflam"))
      )
        return true;
      if (a.includes("sulfa") && drugText.includes("sulfa")) return true;
      return false;
    }) ?? null
  );
}

export interface Icd10Entry {
  code: string;
  en: string;
  ar: string;
  category: string;
}

export const ICD10_CATALOG: Icd10Entry[] = [
  { code: "I10", en: "Essential (primary) hypertension", ar: "ارتفاع ضغط الدم الأساسي", category: "قلب وباطنة" },
  { code: "E11.9", en: "Type 2 diabetes mellitus without complications", ar: "السكري من النوع الثاني", category: "باطنة وغدد" },
  { code: "J06.9", en: "Acute upper respiratory infection", ar: "عدوى حادة بالجهاز التنفسي العلوي", category: "باطنة وأطفال" },
  { code: "J18.9", en: "Pneumonia, unspecified organism", ar: "التهاب رئوي حاد", category: "صدر وباطنة" },
  { code: "K21.9", en: "Gastro-esophageal reflux disease (GERD)", ar: "ارتجاع المريء", category: "جهاز هضمي" },
  { code: "K29.7", en: "Gastritis, unspecified", ar: "التهاب المعدة", category: "جهاز هضمي" },
  { code: "M54.5", en: "Low back pain", ar: "آلام أسفل الظهر", category: "عظام" },
  { code: "M17.9", en: "Osteoarthritis of knee", ar: "خشونة مفصل الركبة", category: "عظام" },
  { code: "I20.9", en: "Angina pectoris, unspecified", ar: "ذبحة صدرية", category: "قلب" },
  { code: "J45.9", en: "Asthma, unspecified", ar: "ربو شعبي", category: "صدر وأطفال" },
  { code: "N39.0", en: "Urinary tract infection", ar: "التهاب المسالك البولية", category: "باطنة ومسالك" },
  { code: "K02.9", en: "Dental caries, unspecified", ar: "تسوس الأسنان", category: "أسنان" },
  { code: "K04.0", en: "Pulpitis", ar: "التهاب عصب السن", category: "أسنان" },
  { code: "H66.9", en: "Otitis media, unspecified", ar: "التهاب الأذن الوسطى", category: "أنف وأذن" },
  { code: "R51", en: "Headache / Migraine", ar: "صداع نصفي / توتري", category: "باطنة ومخ وأعصاب" },
  { code: "K35.8", en: "Acute appendicitis", ar: "التهاب الزائدة الدودية الحاد", category: "جراحة وطوارئ" },
];

export interface LabCatalogTest {
  code: string;
  name: string;
  category: string;
  unit: string;
  referenceRange: string;
  price: number;
}

export const LAB_TEST_CATALOG: LabCatalogTest[] = [
  { code: "CBC-HGB", name: "Hemoglobin (CBC)", category: "Hematology", unit: "g/dL", referenceRange: "12.0 - 16.5", price: 180 },
  { code: "CBC-WBC", name: "WBC Count", category: "Hematology", unit: "10^3/uL", referenceRange: "4.0 - 11.0", price: 90 },
  { code: "CBC-PLT", name: "Platelets Count", category: "Hematology", unit: "10^3/uL", referenceRange: "150 - 450", price: 90 },
  { code: "HBA1C", name: "HbA1c (Glycated Hemoglobin)", category: "Chemistry", unit: "%", referenceRange: "4.0 - 5.6", price: 240 },
  { code: "FBS", name: "Fasting Blood Glucose", category: "Chemistry", unit: "mg/dL", referenceRange: "70 - 99", price: 85 },
  { code: "CREAT", name: "Serum Creatinine", category: "Renal", unit: "mg/dL", referenceRange: "0.7 - 1.3", price: 110 },
  { code: "ALT", name: "ALT (SGPT) Liver Enzyme", category: "Hepatic", unit: "U/L", referenceRange: "7 - 56", price: 120 },
  { code: "AST", name: "AST (SGOT) Liver Enzyme", category: "Hepatic", unit: "U/L", referenceRange: "10 - 40", price: 120 },
  { code: "LIPID-LDL", name: "LDL Cholesterol", category: "Lipid Profile", unit: "mg/dL", referenceRange: "< 100", price: 160 },
  { code: "TSH", name: "Thyroid Stimulating Hormone (TSH)", category: "Hormones", unit: "mIU/L", referenceRange: "0.4 - 4.0", price: 260 },
  { code: "CRP", name: "C-Reactive Protein (Quantitative)", category: "Immunology", unit: "mg/L", referenceRange: "< 5.0", price: 190 },
  { code: "TROP-I", name: "High-Sensitivity Troponin I", category: "Cardiac", unit: "ng/L", referenceRange: "< 14", price: 420 },
  { code: "URINE", name: "Complete Urine Analysis", category: "Microbiology", unit: "HPF", referenceRange: "0 - 5 WBCs", price: 100 },
];

export interface RadiologyCatalogItem {
  modality: "X-Ray" | "CT" | "MRI" | "Ultrasound" | "Echo";
  bodyPart: string;
  studyName: string;
  price: number;
}

export const RADIOLOGY_CATALOG: RadiologyCatalogItem[] = [
  { modality: "X-Ray", bodyPart: "Chest", studyName: "Chest X-Ray (PA & Lateral)", price: 220 },
  { modality: "X-Ray", bodyPart: "Knee", studyName: "Bilateral Knee X-Ray (Standing)", price: 250 },
  { modality: "X-Ray", bodyPart: "Dental", studyName: "Panoramic Dental X-Ray (OPG)", price: 300 },
  { modality: "Ultrasound", bodyPart: "Abdomen & Pelvis", studyName: "Pelvi-Abdominal Ultrasound", price: 380 },
  { modality: "Echo", bodyPart: "Heart", studyName: "Transthoracic Echocardiogram (ECHO)", price: 650 },
  { modality: "CT", bodyPart: "Brain", studyName: "CT Brain without Contrast", price: 950 },
  { modality: "CT", bodyPart: "Chest", studyName: "HRCT Chest", price: 1100 },
  { modality: "MRI", bodyPart: "Lumbar Spine", studyName: "MRI Lumbosacral Spine", price: 1850 },
  { modality: "MRI", bodyPart: "Knee", studyName: "MRI Right Knee Joint", price: 1750 },
];

export const DOSAGE_TEMPLATES = [
  { label: "قرص كل 12 ساعة لمدة 7 أيام", dosage: "1 Tablet", frequency: "BID (Every 12h)", duration: "7 Days", route: "Oral", instructions: "After meals" },
  { label: "قرص يومياً صباحاً لمدة شهر", dosage: "1 Tablet", frequency: "OD (Once daily)", duration: "30 Days", route: "Oral", instructions: "Before breakfast" },
  { label: "قرص كل 8 ساعات عند اللزوم", dosage: "1 Tablet", frequency: "TID (Every 8h)", duration: "5 Days", route: "Oral", instructions: "After food / PRN" },
  { label: "قرص مساءً قبل النوم", dosage: "1 Tablet", frequency: "HS (At bedtime)", duration: "30 Days", route: "Oral", instructions: "Before sleep" },
  { label: "بخّتان عند ضيق التنفس", dosage: "2 Puffs", frequency: "PRN", duration: "As needed", route: "Inhalation", instructions: "Rinse mouth after use" },
  { label: "حقنة عضل مرة واحدة يومياً", dosage: "1 Ampoule", frequency: "OD", duration: "3 Days", route: "IM Injection", instructions: "Under nurse supervision" },
];
