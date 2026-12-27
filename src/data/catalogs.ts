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
  keywords?: string[];
}

export const ICD10_CATALOG: Icd10Entry[] = [
  // القلب والقسطرة
  { code: "I10", en: "Essential (primary) hypertension", ar: "ارتفاع ضغط الدم الأساسي", category: "قلب وقسطرة", keywords: ["ضغط", "صداع", "hypertension", "bp"] },
  { code: "I20.9", en: "Angina pectoris, unspecified", ar: "ذبحة صدرية مستقرة", category: "قلب وقسطرة", keywords: ["صدر", "نهجان", "ذبحة", "قلب", "chest pain", "angina"] },
  { code: "I21.9", en: "Acute myocardial infarction, unspecified", ar: "احتشاء حاد بعضلة القلب (جلطة)", category: "قلب وقسطرة", keywords: ["جلطة", "صدر", "قسطرة", "mi", "acs"] },
  { code: "I25.1", en: "Atherosclerotic heart disease of native coronary artery", ar: "قصور الشرايين التاجية", category: "قلب وقسطرة", keywords: ["تاجي", "قسطرة", "قلب", "cad", "coronary"] },
  { code: "I48.91", en: "Unspecified atrial fibrillation", ar: "رفرفة / رجفان أذيني بالقلب", category: "قلب وقسطرة", keywords: ["خفقان", "ضربات", "رفرفة", "afib", "palpitation"] },
  { code: "I50.9", en: "Heart failure, unspecified", ar: "ضعف / قصور عضلة القلب", category: "قلب وقسطرة", keywords: ["تورم", "نهجان", "عضلة", "hf"] },
  { code: "R00.2", en: "Palpitations", ar: "خفقان وتسارع ضربات القلب", category: "قلب وقسطرة", keywords: ["خفقان", "ضربات", "نبض"] },
  { code: "R07.9", en: "Chest pain, unspecified", ar: "ألم بالصدر غير محدد", category: "قلب وقسطرة", keywords: ["ألم بالصدر", "الم بالصدر", "صدر", "chest"] },

  // باطنة وغدد وسكر
  { code: "E11.9", en: "Type 2 diabetes mellitus without complications", ar: "السكري من النوع الثاني", category: "باطنة وغدد", keywords: ["سكر", "تراكمي", "عطش", "diabetes", "dm"] },
  { code: "E11.65", en: "Type 2 diabetes mellitus with hyperglycemia", ar: "السكري النوع الثاني مع ارتفاع سكر الدم", category: "باطنة وغدد", keywords: ["ارتفاع سكر", "سكر عالي", "hyperglycemia"] },
  { code: "E03.9", en: "Hypothyroidism, unspecified", ar: "قصور نشاط الغدة الدرقية", category: "باطنة وغدد", keywords: ["غدة", "درقية", "خمول", "tsh", "thyroid"] },
  { code: "E05.90", en: "Thyrotoxicosis, unspecified", ar: "فرط نشاط الغدة الدرقية", category: "باطنة وغدد", keywords: ["غدة", "نشاط", "نحافة", "خفقان"] },
  { code: "E78.5", en: "Hyperlipidemia, unspecified", ar: "ارتفاع الكوليسترول والدهون الثلاثية", category: "باطنة وغدد", keywords: ["كوليسترول", "دهون", "lipid"] },
  { code: "D50.9", en: "Iron deficiency anemia, unspecified", ar: "أنيميا نقص الحديد", category: "باطنة وغدد", keywords: ["أنيميا", "انيميا", "دوخة", "إرهاق", "هيموجلوبين", "anemia"] },
  { code: "E55.9", en: "Vitamin D deficiency, unspecified", ar: "نقص فيتامين د", category: "باطنة وغدد", keywords: ["فيتامين", "عظام", "إرهاق", "vit d"] },
  { code: "N39.0", en: "Urinary tract infection, site not specified", ar: "التهاب المسالك البولية", category: "باطنة وغدد", keywords: ["حرقان", "بول", "مسالك", "uti"] },

  // الجهاز الهضمي والمناظير
  { code: "K21.9", en: "Gastro-esophageal reflux disease (GERD)", ar: "ارتجاع المريء", category: "جهاز هضمي ومناظير", keywords: ["ارتجاع", "حموضة", "حرقة", "معدة", "gerd"] },
  { code: "K29.7", en: "Gastritis, unspecified", ar: "التهاب جدار المعدة", category: "جهاز هضمي ومناظير", keywords: ["معدة", "فم المعدة", "غثيان", "منظار", "gastritis"] },
  { code: "K25.9", en: "Gastric ulcer, unspecified", ar: "قرحة المعدة", category: "جهاز هضمي ومناظير", keywords: ["قرحة", "معدة", "منظار", "ulcer"] },
  { code: "K58.9", en: "Irritable bowel syndrome without diarrhea", ar: "القولون العصبي", category: "جهاز هضمي ومناظير", keywords: ["قولون", "انتفاخ", "مغص", "ibs"] },
  { code: "K80.20", en: "Calculus of gallbladder without cholecystitis", ar: "حصوات المرارة", category: "جهاز هضمي ومناظير", keywords: ["مرارة", "حصوة", "بطن", "gallstone"] },
  { code: "A09", en: "Infectious gastroenteritis and colitis", ar: "نزلة معوية حادة", category: "جهاز هضمي ومناظير", keywords: ["إسهال", "اسهال", "قيء", "مغص", "نزلة معوية"] },

  // الصدر والجهاز التنفسي
  { code: "J06.9", en: "Acute upper respiratory infection", ar: "عدوى حادة بالجهاز التنفسي العلوي", category: "صدر وتنفس", keywords: ["برد", "زكام", "حلق", "كحة", "حرارة", "urti"] },
  { code: "J18.9", en: "Pneumonia, unspecified organism", ar: "التهاب رئوي حاد", category: "صدر وتنفس", keywords: ["التهاب رئوي", "سعال", "بلغم", "حرارة", "pneumonia"] },
  { code: "J20.9", en: "Acute bronchitis, unspecified", ar: "التهاب شعبي حاد", category: "صدر وتنفس", keywords: ["كحة", "شعب", "بلغم", "bronchitis"] },
  { code: "J45.909", en: "Unspecified asthma, uncomplicated", ar: "ربو شعبي / حساسية صدر", category: "صدر وتنفس", keywords: ["ربو", "تزييق", "ضيق تنفس", "حساسية صدر", "asthma"] },
  { code: "J44.9", en: "Chronic obstructive pulmonary disease (COPD)", ar: "السدة الرئوية المزمنة", category: "صدر وتنفس", keywords: ["تدخين", "سدة", "ضيق تنفس", "copd"] },

  // العظام والمفاصل
  { code: "M54.5", en: "Low back pain", ar: "آلام أسفل الظهر", category: "عظام ومفاصل", keywords: ["ظهر", "فقرات", "غضروف", "back pain"] },
  { code: "M54.2", en: "Cervicalgia (Neck pain)", ar: "آلام الرقبة والفقرات العنقية", category: "عظام ومفاصل", keywords: ["رقبة", "عنقية", "تنميل"] },
  { code: "M17.9", en: "Osteoarthritis of knee, unspecified", ar: "خشونة مفصل الركبة", category: "عظام ومفاصل", keywords: ["ركبة", "خشونة", "مفاصل", "knee"] },
  { code: "M25.51", en: "Pain in shoulder", ar: "آلام مفصل الكتف", category: "عظام ومفاصل", keywords: ["كتف", "ذراع", "ألم بالمفاصل"] },
  { code: "M79.1", en: "Myalgia (Muscle pain)", ar: "آلام وإجهاد العضلات", category: "عظام ومفاصل", keywords: ["عضلات", "شد عضلي", "تكسير"] },

  // الأسنان
  { code: "K02.9", en: "Dental caries, unspecified", ar: "تسوس الأسنان", category: "أسنان", keywords: ["تسوس", "ضرس", "سن", "أسنان", "dental"] },
  { code: "K04.0", en: "Pulpitis", ar: "التهاب عصب السن / الضرس", category: "أسنان", keywords: ["عصب", "حشو عصب", "ألم ضرس", "pulpitis"] },
  { code: "K04.7", en: "Periapical abscess without sinus", ar: "خراج باللثة / جذور الأسنان", category: "أسنان", keywords: ["خراج", "تورم", "لثة", "ضرس"] },
  { code: "K05.1", en: "Chronic gingivitis", ar: "التهاب اللثة المزمن", category: "أسنان", keywords: ["لثة", "نزيف", "جير"] },

  // المخ والأعصاب
  { code: "R51", en: "Headache", ar: "صداع توتري / عام", category: "مخ وأعصاب", keywords: ["صداع", "رأس", "headache"] },
  { code: "G43.909", en: "Migraine, unspecified", ar: "صداع نصفي (شقيقة)", category: "مخ وأعصاب", keywords: ["نصفي", "شقيقة", "صداع", "migraine"] },
  { code: "G56.0", en: "Carpal tunnel syndrome", ar: "اختناق العصب الأوسط باليد", category: "مخ وأعصاب", keywords: ["تنميل", "يد", "عصب"] },
  { code: "R42", en: "Dizziness and giddiness", ar: "دوخة ودوار", category: "مخ وأعصاب", keywords: ["دوخة", "دوار", "عدم اتزان"] },

  // أنف وأذن وحنجرة
  { code: "H66.9", en: "Otitis media, unspecified", ar: "التهاب الأذن الوسطى", category: "أنف وأذن", keywords: ["أذن", "اذن", "سمع", "otitis"] },
  { code: "J01.90", en: "Acute sinusitis, unspecified", ar: "التهاب الجيوب الأنفية الحاد", category: "أنف وأذن", keywords: ["جيوب", "أنف", "صداع", "sinusitis"] },
  { code: "J03.90", en: "Acute tonsillitis, unspecified", ar: "التهاب اللوزتين الحاد", category: "أنف وأذن", keywords: ["لوز", "حلق", "بلع", "حرارة"] },

  // جراحة ومسالك وأوعية ونساء وجلدية
  { code: "K35.80", en: "Unspecified acute appendicitis", ar: "التهاب الزائدة الدودية الحاد", category: "جراحة ومسالك", keywords: ["زائدة", "بطن", "جراحة"] },
  { code: "K40.90", en: "Unilateral inguinal hernia", ar: "فتق إربي", category: "جراحة ومسالك", keywords: ["فتق", "جراحة"] },
  { code: "N20.0", en: "Calculus of kidney", ar: "حصوات الكلى (مغص كلوي)", category: "جراحة ومسالك", keywords: ["كلى", "كلوي", "جنب", "حصوة"] },
  { code: "N40.0", en: "Benign prostatic hyperplasia", ar: "تضخم البروستاتا الحميد", category: "جراحة ومسالك", keywords: ["بروستاتا", "بول", "مسالك"] },
  { code: "I83.90", en: "Varicose veins of lower extremities", ar: "دوالي الساقين", category: "جراحة ومسالك", keywords: ["دوالي", "أوعية", "ساق"] },
  { code: "O26.90", en: "Pregnancy related condition (Antenatal care)", ar: "متابعة حمل", category: "نساء وجلدية", keywords: ["حمل", "متابعة حمل", "نساء", "سونار"] },
  { code: "N92.0", en: "Excessive and frequent menstruation", ar: "اضطرابات الدورة الشهرية", category: "نساء وجلدية", keywords: ["دورة", "نزيف", "نساء"] },
  { code: "L20.9", en: "Atopic dermatitis (Eczema)", ar: "إكزيما وحساسية الجلد", category: "نساء وجلدية", keywords: ["جلد", "حساسية", "هرش", "حكة", "إكزيما"] },
  { code: "L70.0", en: "Acne vulgaris", ar: "حب الشباب", category: "نساء وجلدية", keywords: ["حبوب", "بشرة", "جلدية"] },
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
