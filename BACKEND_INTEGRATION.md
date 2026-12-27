# دليل ربط الواجهة الأمامية بالخادم (Backend Integration Guide)

واجهة نظام **مستشفى أمان الحياة (Aman El-Hayat HIS)** مبنية بالكامل وجاهزة للنشر الإنتاجي مع طبقة خدمات REST API موحدة ومصممة بعقود TypeScript كاملة.

## 1. تفعيل الربط مع الخادم (خطوتان فقط)
1. انسخ الملف `.env.example` إلى `.env.local` (أو أضف المتغيرات في إعدادات Vercel / خادم الاستضافة المحلي):
   ```env
   NEXT_PUBLIC_API_BASE_URL=https://your-hospital-server/api/v1
   NEXT_PUBLIC_USE_MOCK=false
   ```
2. أعد تشغيل الخادم (`npm run build && npm run start`).

## 2. المصادقة والأمان (JWT + RBAC)
- **عميل HTTP الموحد:** `src/services/httpClient.ts`
  - يرسل التوكن تلقائياً في الهيدر `Authorization: Bearer <accessToken>`.
  - يعالج تلقائياً استجابات `401 Unauthorized` بمسح الجلسة وإعادة التوجيه الآمن إلى `/login`.
- **نقاط نهاية المصادقة:**
  - `POST /auth/login` → `{ username, password }` → يعيد `{ data: { accessToken, user: { id, fullName, role, departmentId } } }`
  - `POST /auth/refresh`
  - `POST /auth/logout`
  - `GET /auth/me`

## 3. خريطة نقاط النهاية (REST API Controllers)
جميع العقود مكتوبة ومصنّفة في `src/services/hisApi.ts` والـ DTOs في `src/types/his.ts` و `src/types/api.ts`:
- **الاستقبال والمرضى:** `/patients`, `/appointments`
- **التمريض والعيادات وICD-10:** `/triage/*`, `/emr/*`
- **الطوارئ والداخلي والعناية والعمليات:** `/emergency/*`, `/inpatient/*`, `/surgery/*`
- **المعمل وبنك الدم والصيدلية والمخازن:** `/laboratory/*`, `/blood-bank/*`, `/pharmacy/*`, `/inventory/*`
- **الأشعة (اختياري عبر Feature Flag):** `/radiology/*`
- **الخزنة والتأمين والحسابات والقيود:** `/billing/*`, `/accounting/*`
- **الأصول والتعقيم وبلاغات الصيانة:** `/assets/*`, `/maintenance/*`
- **النماذج الإدارية والموارد البشرية والبصمة:** `/admin-forms/*`, `/hr/*`
- **المستخدمون والأدوار والتدقيق والإعدادات:** `/users/*`, `/roles/*`, `/audit/*`, `/settings`
