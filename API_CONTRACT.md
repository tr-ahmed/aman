# ASP.NET Core Web API Integration Contract — Aman El-Hayat Full HIS

هذا الملف يوثّق خريطة الـ **20 ASP.NET Core Controllers** والـ DTOs المطلوبة للربط المباشر مع واجهة Next.js الموجودة في هذا المشروع (تغطي **22 شاشة طبية وإدارية كاملة**).

## 1. تفعيل الربط الإنتاجي بالـ Backend

انسخ ملف `.env.example` إلى `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=https://localhost:7001/api/v1
NEXT_PUBLIC_USE_MOCK=false
```

* عند `NEXT_PUBLIC_USE_MOCK=true`: يعمل النظام بوضع **الديمو التفاعلي الكامل Offline** مع حفظ تلقائي في `localStorage` وتبديل فوري بين 10 أدوار وظيفية.
* عند `NEXT_PUBLIC_USE_MOCK=false`:
  - شاشة `/login` تتصل فعلياً بـ `POST /api/v1/auth/login` وتحفظ JWT Token تلقائياً في `httpClient.ts`.
  - كل دوال الاتصال جاهزة ومطبّقة في [src/services/hisApi.ts](file:///e:/aman/src/services/hisApi.ts) و [src/services/httpClient.ts](file:///e:/aman/src/services/httpClient.ts).
  - جميع الـ TypeScript DTOs مطابقة 1:1 لـ JSON `camelCase` من ASP.NET Core داخل [src/types/his.ts](file:///e:/aman/src/types/his.ts) و [src/types/api.ts](file:///e:/aman/src/types/api.ts).

---

## 2. شكل الاستجابة الموحّد (Standard ASP.NET Core Response Wrapper)

```csharp
public class ApiResponse<T>
{
    public bool Success { get; set; } = true;
    public string? Message { get; set; }
    public T Data { get; set; } = default!;
    public Dictionary<string, string[]>? Errors { get; set; }
    public string? TraceId { get; set; }
}

public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages { get; set; }
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;
}
```

---

## 3. خريطة جميع الـ Controllers والـ Endpoints (20 Controllers)

| # | Module | ASP.NET Controller | Endpoints |
| :--- | :--- | :--- | :--- |
| 1 | **Auth & JWT** | `AuthController` | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| 2 | **Patients (MPI)** | `PatientsController` | `GET /patients`, `GET /patients/{id}`, `POST /patients`, `PUT /patients/{id}` |
| 3 | **Reception & Queue** | `AppointmentsController` | `GET /appointments`, `POST /appointments`, `PATCH /appointments/{id}/status` |
| 4 | **Nursing Triage** | `TriageController` | `POST /triage/vitals`, `GET /triage/patients/{patientId}/vitals` |
| 5 | **OPD, EMR & Dental** | `EmrController` | `GET /emr/patients/{patientId}/encounters`, `POST /emr/encounters` |
| 6 | **Emergency (ER)** | `EmergencyController` | `GET /emergency/cases`, `POST /emergency/cases`, `PATCH /emergency/cases/{id}/status`, `POST /emergency/cases/{id}/transfer-inpatient` |
| 7 | **Inpatient & ICU** | `InpatientController` | `GET /inpatient/beds`, `PATCH /inpatient/beds/{id}/status`, `PATCH /inpatient/beds/{id}/rate`, `GET/POST /inpatient/admissions`, `POST /inpatient/admissions/{id}/discharge`, `PUT /inpatient/admissions/{id}/icu-metrics` |
| 8 | **Surgery (OR)** | `SurgeryController` | `GET /surgery/cases`, `POST /surgery/cases`, `PATCH /surgery/cases/{id}/status` |
| 9 | **Laboratory (LIS)** | `LaboratoryController` | `GET/POST /laboratory/catalog`, `PATCH /laboratory/catalog/{code}/price`, `GET/POST /laboratory/orders`, `PATCH /laboratory/orders/{id}/status`, `PUT /laboratory/orders/{id}/results` |
| 10 | **Radiology (RIS)** | `RadiologyController` | `GET/POST /radiology/catalog`, `PATCH /radiology/catalog/{id}/price`, `GET/POST /radiology/orders`, `PUT /radiology/orders/{id}/report` |
| 11 | **Blood Bank** | `BloodBankController` | `GET/POST /blood-bank/units`, `GET/POST /blood-bank/requests`, `PATCH /blood-bank/requests/{id}/status` |
| 12 | **Pharmacy** | `PharmacyController` | `GET/POST /pharmacy/drugs`, `PUT /pharmacy/drugs/{id}`, `POST /pharmacy/drugs/{id}/restock`, `GET /pharmacy/dispense-orders`, `POST /pharmacy/dispense-orders/{id}/dispense` |
| 13 | **Medical Inventory** | `InventoryController` | `GET/POST /inventory/supplies`, `GET/POST /inventory/requisitions`, `POST /inventory/requisitions/{id}/fulfill`, `GET/POST /inventory/purchase-orders`, `POST /inventory/purchase-orders/{id}/receive` |
| 14 | **Biomedical & CSSD** | `AssetsController` | `GET/POST /assets/equipment`, `PATCH /assets/equipment/{id}/status`, `POST /assets/equipment/{id}/maintenance`, `GET/POST /assets/cssd-cycles`, `PATCH /assets/cssd-cycles/{id}/status` |
| 15 | **Physiotherapy** | `PhysiotherapyController` | `GET/POST /physiotherapy/plans`, `POST /physiotherapy/plans/{id}/sessions` |
| 16 | **Billing & Cashier** | `BillingController` | `GET/POST /billing/invoices`, `POST /billing/invoices/{id}/pay` |
| 17 | **Insurance & Claims** | `BillingController` | `GET/POST /billing/insurance`, `PUT /billing/insurance/{id}` |
| 18 | **HR & Roster** | `HrController` | `GET/POST /hr/staff`, `PUT /hr/staff/{id}` |
| 19 | **Departments** | `DepartmentsController` | `GET/POST /departments`, `PATCH /departments/{id}/fee` |
| 20 | **Settings & Audit** | `SettingsController` | `GET/PUT /settings/hospital`, `GET /settings/audit-logs` |

---

## 4. توصيات تنفيذ ASP.NET Core Backend (SQL Server + EF Core)
1. تفعيل **CORS** للسماح لـ `http://localhost:3000` ودومين الإنتاج.
2. استخدام **JWT Bearer Authentication** مع سياسات صلاحيات مطابقة لـ `UserRole` (`admin`, `reception`, `nurse`, `doctor`, `emergency`, `lab`, `radiology`, `pharmacy`, `cashier`, `hr`).
3. إضافة **SignalR Hub** (`/hubs/queue`) لتحديث شاشة نداء الدور (`/queue-display`) ومركز الإشعارات لحظياً بين شاشات المستشفى.
4. تخزين ملفات صور الأشعة (DICOM/JPG) وتقارير PDF على **Azure Blob / S3 / Local Protected Storage**.
