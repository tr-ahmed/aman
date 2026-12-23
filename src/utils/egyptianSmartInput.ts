// Smart Egyptian Clinical Data Entry Helpers
// 1. 14-digit Egyptian National ID parser (DOB, Age, Gender, Governorate, live validation)
// 2. Smart Arabic-to-English Name transliteration (Egyptian common names + phonetic fallback)
// 3. Egyptian Mobile Phone live validation (010/011/012/015 + carrier badge)

export const EGYPT_GOVERNORATES: Record<string, string> = {
  "01": "القاهرة",
  "02": "الإسكندرية",
  "03": "بورسعيد",
  "04": "السويس",
  "11": "دمياط",
  "12": "الدقهلية",
  "13": "الشرقية",
  "14": "القليوبية",
  "15": "كفر الشيخ",
  "16": "الغربية",
  "17": "المنوفية",
  "18": "البحيرة",
  "19": "الإسماعيلية",
  "21": "الجيزة",
  "22": "بني سويف",
  "23": "الفيوم",
  "24": "المنيا",
  "25": "أسيوط",
  "26": "سوهاج",
  "27": "قنا",
  "28": "أسوان",
  "29": "الأقصر",
  "31": "البحر الأحمر",
  "32": "الوادي الجديد",
  "33": "مطروح",
  "34": "شمال سيناء",
  "35": "جنوب سيناء",
  "88": "خارج الجمهورية",
};

export interface NationalIdParseResult {
  cleaned: string;
  isComplete: boolean;
  isValid: boolean;
  error?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  age?: number;
  gender?: "male" | "female";
  governorate?: string;
}

export function parseEgyptianNationalId(raw: string): NationalIdParseResult {
  const cleaned = raw.replace(/\D/g, "").slice(0, 14);
  if (!cleaned) {
    return { cleaned, isComplete: false, isValid: false };
  }

  const centuryDigit = cleaned[0];
  if (centuryDigit !== "2" && centuryDigit !== "3") {
    return {
      cleaned,
      isComplete: cleaned.length === 14,
      isValid: false,
      error: "الرقم القومي المصري يجب أن يبدأ بـ 2 (مواليد 1900) أو 3 (مواليد 2000)",
    };
  }

  // Validate partial month as soon as 5 digits are entered
  if (cleaned.length >= 5) {
    const month = parseInt(cleaned.slice(3, 5), 10);
    if (month < 1 || month > 12) {
      return {
        cleaned,
        isComplete: cleaned.length === 14,
        isValid: false,
        error: "شهر الميلاد في الرقم القومي غير صحيح (01 إلى 12)",
      };
    }
  }

  // Validate partial day as soon as 7 digits are entered
  if (cleaned.length >= 7) {
    const year = (centuryDigit === "2" ? 1900 : 2000) + parseInt(cleaned.slice(1, 3), 10);
    const month = parseInt(cleaned.slice(3, 5), 10);
    const day = parseInt(cleaned.slice(5, 7), 10);
    const checkDate = new Date(year, month - 1, day);
    if (
      checkDate.getFullYear() !== year ||
      checkDate.getMonth() !== month - 1 ||
      checkDate.getDate() !== day
    ) {
      return {
        cleaned,
        isComplete: cleaned.length === 14,
        isValid: false,
        error: "تاريخ الميلاد المستخرج من الرقم القومي غير صالح",
      };
    }
  }

  // Validate governorate as soon as 9 digits are entered
  if (cleaned.length >= 9) {
    const govCode = cleaned.slice(7, 9);
    if (!EGYPT_GOVERNORATES[govCode]) {
      return {
        cleaned,
        isComplete: cleaned.length === 14,
        isValid: false,
        error: `كود المحافظة (${govCode}) غير مسجل ضمن محافظات مصر`,
      };
    }
  }

  if (cleaned.length < 14) {
    return {
      cleaned,
      isComplete: false,
      isValid: false,
      error: `متبقي ${14 - cleaned.length} أرقام لاكتمال الرقم القومي`,
    };
  }

  const year = (centuryDigit === "2" ? 1900 : 2000) + parseInt(cleaned.slice(1, 3), 10);
  const month = parseInt(cleaned.slice(3, 5), 10);
  const day = parseInt(cleaned.slice(5, 7), 10);
  const govCode = cleaned.slice(7, 9);
  const genderDigit = parseInt(cleaned[12], 10);

  const dobStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const now = new Date();
  let age = now.getFullYear() - year;
  const mDiff = now.getMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }

  if (age < 0 || age > 125) {
    return {
      cleaned,
      isComplete: true,
      isValid: false,
      error: "تاريخ الميلاد في الرقم القومي غير منطقي",
    };
  }

  return {
    cleaned,
    isComplete: true,
    isValid: true,
    dateOfBirth: dobStr,
    age,
    gender: genderDigit % 2 === 1 ? "male" : "female",
    governorate: EGYPT_GOVERNORATES[govCode],
  };
}

export interface PhoneValidationResult {
  cleaned: string;
  isValid: boolean;
  carrier?: string;
  error?: string;
}

export function validateEgyptianPhone(raw: string): PhoneValidationResult {
  const cleaned = raw.replace(/\D/g, "").slice(0, 11);
  if (!cleaned) return { cleaned, isValid: false };

  if (cleaned.length >= 2 && !cleaned.startsWith("01")) {
    return { cleaned, isValid: false, error: "رقم الموبايل المصري يجب أن يبدأ بـ 01" };
  }

  const carriers: Record<string, string> = {
    "010": "فودافون",
    "011": "اتصالات",
    "012": "أورنج",
    "015": "WE",
  };

  if (cleaned.length >= 3) {
    const prefix = cleaned.slice(0, 3);
    if (!carriers[prefix]) {
      return { cleaned, isValid: false, error: "مقدمة الشبكة غير صحيحة (010 / 011 / 012 / 015)" };
    }
    if (cleaned.length < 11) {
      return {
        cleaned,
        isValid: false,
        carrier: carriers[prefix],
        error: `متبقي ${11 - cleaned.length} أرقام`,
      };
    }
    return { cleaned, isValid: true, carrier: carriers[prefix] };
  }

  return { cleaned, isValid: false, error: `متبقي ${11 - cleaned.length} أرقام` };
}

export function validateArabicName(name: string): { isValid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) return { isValid: false };
  if (/\d/.test(trimmed)) {
    return { isValid: false, error: "الاسم لا يجب أن يحتوي على أرقام" };
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 2) {
    return { isValid: false, error: "يُفضل إدخال الاسم ثلاثي أو رباعي على الأقل" };
  }
  return { isValid: true };
}

// Common Egyptian Names Dictionary for Natural English Spelling
const COMMON_NAMES_MAP: Record<string, string> = {
  محمد: "Mohamed",
  احمد: "Ahmed",
  أحمد: "Ahmed",
  محمود: "Mahmoud",
  مصطفي: "Mostafa",
  مصطفى: "Mostafa",
  علي: "Ali",
  على: "Ali",
  عمر: "Omar",
  عمرو: "Amr",
  خالد: "Khaled",
  كريم: "Karim",
  طارق: "Tarek",
  حسن: "Hassan",
  حسين: "Hussein",
  ابراهيم: "Ibrahim",
  إبراهيم: "Ibrahim",
  يوسف: "Youssef",
  ياسين: "Yassin",
  ياسر: "Yasser",
  شريف: "Sherif",
  هشام: "Hesham",
  وائل: "Wael",
  وليد: "Walid",
  سمير: "Samir",
  عادل: "Adel",
  علاء: "Alaa",
  ايمن: "Ayman",
  أيمن: "Ayman",
  اسلام: "Islam",
  إسلام: "Islam",
  اشرف: "Ashraf",
  أشرف: "Ashraf",
  اسماعيل: "Ismail",
  إسماعيل: "Ismail",
  مصري: "Masry",
  سيد: "Sayed",
  السيد: "El-Sayed",
  عبد: "Abdel",
  الله: "Allah",
  الرحمن: "Rahman",
  العزيز: "Aziz",
  الفتاح: "Fattah",
  الكريم: "Karim",
  الحميد: "Hamid",
  المجيد: "Mageed",
  النبي: "Naby",
  فاطمة: "Fatma",
  فاطمه: "Fatma",
  سارة: "Sara",
  ساره: "Sara",
  مريم: "Mariam",
  نورهان: "Nourhan",
  نور: "Nour",
  سلمى: "Salma",
  سلمي: "Salma",
  ندى: "Nada",
  ندي: "Nada",
  منى: "Mona",
  مني: "Mona",
  يارا: "Yara",
  هبة: "Heba",
  هبه: "Heba",
  داليا: "Dalia",
  أمل: "Amal",
  امل: "Amal",
  إيمان: "Eman",
  ايمان: "Eman",
  آية: "Aya",
  اية: "Aya",
  منة: "Menna",
  منه: "Menna",
  رنا: "Rana",
  نهى: "Noha",
  نهي: "Noha",
  اسماء: "Asmaa",
  أسماء: "Asmaa",
  عائشة: "Aisha",
  خديجة: "Khadija",
  حبيبة: "Habiba",
  فرح: "Farah",
  ملك: "Malak",
  جنى: "Jana",
  فاروق: "Farouk",
  فوزي: "Fawzy",
  منصور: "Mansour",
  المنصوري: "El-Mansoury",
  الشافعي: "El-Shafei",
  الشاذلي: "El-Shazly",
  الجندي: "El-Gendy",
  المنشاوي: "El-Menshawy",
  السعيد: "El-Saeed",
  نصار: "Nassar",
  حسني: "Hosny",
  جمال: "Gamal",
  كامل: "Kamel",
  نبيل: "Nabil",
  فؤاد: "Fouad",
  زايد: "Zayed",
  علام: "Allam",
  صلاح: "Salah",
  الدين: "El-Din",
  سالم: "Salem",
  سامي: "Samy",
  تامر: "Tamer",
  رامي: "Ramy",
  شادي: "Shady",
  هاني: "Hany",
  حاتم: "Hatem",
  مجدي: "Magdy",
  عماد: "Emad",
  ايهاب: "Ehab",
  إيهاب: "Ehab",
  ماجد: "Maged",
  باسم: "Bassem",
  سيف: "Seif",
  ادم: "Adam",
  آدم: "Adam",
  حمزة: "Hamza",
  زياد: "Ziad",
  معاذ: "Moaz",
  بلال: "Belal",
};

const CHAR_MAP: Record<string, string> = {
  أ: "a",
  إ: "e",
  آ: "a",
  ا: "a",
  ب: "b",
  ت: "t",
  ث: "th",
  ج: "g",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "z",
  ر: "r",
  ز: "z",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "d",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "k",
  ك: "k",
  ل: "l",
  م: "m",
  ن: "n",
  ه: "h",
  ة: "a",
  و: "w",
  ؤ: "o",
  ي: "y",
  ى: "a",
  ئ: "e",
  ء: "",
};

function capitalize(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function transliterateArabicNameToEnglish(arabicName: string): string {
  const cleaned = arabicName
    .replace(/[\u064B-\u065F]/g, "") // strip tashkeel
    .trim();
  if (!cleaned) return "";

  // Handle common compound names first ("عبد الله", "عبد الرحمن", etc.)
  const rawWords = cleaned.split(/\s+/).filter(Boolean);
  const result: string[] = [];

  for (let i = 0; i < rawWords.length; i++) {
    const w = rawWords[i];
    const next = rawWords[i + 1];

    if (w === "عبد" && next) {
      const second = COMMON_NAMES_MAP[next];
      if (next === "الله") {
        result.push("Abdullah");
        i++;
        continue;
      }
      if (second) {
        result.push(`Abdel${second.toLowerCase()}`);
        i++;
        continue;
      }
    }

    if (COMMON_NAMES_MAP[w]) {
      result.push(COMMON_NAMES_MAP[w]);
      continue;
    }

    // Handle "ال" prefix
    let target = w;
    let prefix = "";
    if (target.startsWith("ال") && target.length > 3) {
      prefix = "El-";
      target = target.slice(2);
      if (COMMON_NAMES_MAP[target]) {
        result.push(`${prefix}${COMMON_NAMES_MAP[target]}`);
        continue;
      }
    }

    let phonetic = "";
    for (const ch of target) {
      phonetic += CHAR_MAP[ch] ?? ch;
    }
    phonetic = phonetic.replace(/(.)\1{2,}/g, "$1$1");
    result.push(prefix ? `${prefix}${capitalize(phonetic)}` : capitalize(phonetic));
  }

  return result.join(" ");
}
