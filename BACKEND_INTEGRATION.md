# المواصفات الفنية الكاملة وتقرير العقود والكيانات للباك إند (Backend Technical Specification)
**المشروع:** نظام إدارة مستشفى أمان الحياة (Aman El-Hayat Hospital Information System — HIS)  
**الواجهة الأمامية:** Next.js 16 (App Router + TypeScript) — مكتملة وجاهزة للربط  
**طبقة الاتصال الجاهزة في الفرونت:** `src/services/httpClient.ts` و `src/services/hisApi.ts` و `src/types/his.ts` و `src/types/api.ts`

---

## 1. الإعدادات القياسية للـ API وبروتوكول الاتصال

### 1.1 تفعيل الربط من الفرونت (متغيرات البيئة `.env.local`)
```env
NEXT_PUBLIC_API_BASE_URL=https://your-hospital-server/api/v1
NEXT_PUBLIC_USE_MOCK=false
```
- **صيغة JSON:** جميع الحقول بـ `camelCase` مطابقة 1:1 لملف `src/types/his.ts`.
- **التواريخ والأوقات:** `YYYY-MM-DD` للتواريخ، و `YYYY-MM-DD HH:mm` أو ISO-8601 للطوابع الزمنية.
- **العملة الافتراضية:** `ج.م` (مقروءة من `HospitalSettings.currency`).

### 1.2 غلاف الاستجابة الموحد (`ApiResponse<T>`) والترقيم (`PagedResult<T>`)
```json
// Success Response (200 / 201)
{
  "success": true,
  "message": "تمت العملية بنجاح",
  "data": { },
  "traceId": "00-abc123..."
}

// Validation / Business Error Response (400 / 409 / 422)
{
  "success": false,
  "message": "الرقم القومي مسجل مسبقاً للمريض MRN-2026-1001",
  "data": null,
  "errors": {
    "nationalId": ["Duplicate nationalId"]
  }
}

// PagedResult<T>
{
  "items": [],
  "pageNumber": 1,
  "pageSize": 25,
  "totalCount": 140,
  "totalPages": 6,
  "hasPreviousPage": false,
  "hasNextPage": true
}
```

### 1.3 المصادقة والأمان (JWT + RBAC)
- يرسل الفرونت التوكن تلقائياً في كل طلب: `Authorization: Bearer <accessToken>`.
- عند انتهاء الجلسة وإرجاع `401 Unauthorized`، يقوم `httpClient.ts` تلقائياً بمسح التوكن وإعادة توجيه المستخدم إلى `/login`.
- يجب على الباك إند فرض **RBAC** على كل Endpoint بناءً على `RoleDefinition.permissions` (`view`, `create`, `edit`, `delete`, `print`, `export`) و `allowedRoutes`.

---

## 2. مخطط العلاقات الأساسي (Core ERD)

```mermaid
erDiagram
    Department ||--o{ StaffMember : employs
    Department ||--o{ Appointment : schedules
    Department ||--o{ Bed : contains
    InsuranceCompany ||--o{ Patient : covers
    Patient ||--o{ Appointment : books
    Patient ||--o{ VitalsRecord : records
    Patient ||--o{ MedicalEncounter : has
    Patient ||--o{ EmergencyCase : visits
    Patient ||--o{ InpatientAdmission : admitted
    Patient ||--o{ SurgeryCase : undergoes
    Patient ||--o{ LabOrder : orders
    Patient ||--o{ RadiologyOrder : orders
    Patient ||--o{ DispenseOrder : prescribed
    Patient ||--o{ Invoice : billed
    Bed ||--o{ InpatientAdmission : hosts
    InpatientAdmission ||--o{ MarOrder : tracks
    InpatientAdmission ||--o{ ProgressNote : logs
    MedicalEncounter ||--o{ PrescriptionItem : contains
    MedicalEncounter ||--o{ DentalToothRecord : charts
    Invoice ||--o{ InvoiceItem : details
    Invoice ||--o{ JournalEntry : auto_posts
    JournalEntry ||--o{ JournalLine : balances
    PharmacyDrug ||--o{ StockBatch : batches_fefo
    MedicalSupplyItem ||--o{ StockBatch : batches_fefo
    StaffMember ||--o{ AttendanceLog : punches
    RoleDefinition ||--o{ SystemUser : assigns
```

---

## 3. تفاصيل الكيانات وجداول قاعدة البيانات (38 كياناً)

### المجموعة الأولى: النواة والأمان والإعدادات (Core & RBAC)

#### 1. `HospitalSettings` (إعدادات المستشفى — صف واحد Singleton)
| الحقل | النوع | الوصف / القيود |
|---|---|---|
| `nameAr` / `nameEn` | `string` | اسم المستشفى بالعربية والإنجليزية |
| `taglineAr` | `string` | الشعار التسويقي |
| `phone` / `hotline` | `string` | التليفون والخط الساخن |
| `address` / `email` | `string` | العنوان والبريد الرسمي |
| `licenseNumber` / `taxNumber` | `string` | رقم الترخيص والبطاقة الضريبية (يُطبع في النماذج الرسمية A4) |
| `currency` | `string` | العملة (افتراضي `ج.م`) |

#### 2. `Department` (الأقسام والعيادات)
| الحقل | النوع | القيود |
|---|---|---|
| `id` | `UUID / string` | PK |
| `code` | `string(16)` | **UNIQUE** (مثال: `IM`, `CD`, `CATH`, `END`, `ICU`, `OR`, `LAB`) |
| `nameAr` / `nameEn` | `string` | Required |
| `type` | `enum` | `clinic \| emergency \| inpatient \| icu \| or \| diagnostic \| pharmacy \| admin` |
| `floor` / `roomRange` | `string` | مثال: `الدور التاسع` / `ICU-01 - ICU-06` |
| `headDoctorName` | `string` | رئيس القسم |
| `defaultFee` | `decimal(12,2)` | سعر الكشف الافتراضي |
| `isActive` | `boolean` | نشط/موقوف |

#### 3. `RoleDefinition` (الأدوار الوظيفية والصلاحيات)
| الحقل | النوع | القيود |
|---|---|---|
| `id` | `string` | PK (`admin`, `reception`, `nurse`, `doctor`, `emergency`, `lab`, `radiology`, `pharmacy`, `cashier`, `hr` + أدوار مخصصة) |
| `code` / `nameAr` / `description` | `string` | UNIQUE `code` |
| `isSystemRole` | `boolean` | يمنع حذف الأدوار الأساسية |
| `allowedRoutes` | `string[] (JSONB)` | المسارات المسموحة (`/reception`, `/clinics`, ...) |
| `permissions` | `JSONB` | `{ view, create, edit, delete, print, export }` |

#### 4. `SystemUser` (حسابات المستخدمين)
| الحقل | النوع | القيود |
|---|---|---|
| `id` | `UUID` | PK |
| `username` / `email` | `string` | **UNIQUE** |
| `passwordHash` | `string` | (خادم فقط — لا يُرسل للفرونت) |
| `fullName` / `title` / `phone` | `string` | بيانات المستخدم |
| `roleId` | `string` | FK → `RoleDefinition.id` |
| `departmentId` | `string?` | FK → `Department.id` |
| `staffId` / `doctorId` | `string?` | FK → `StaffMember.id` (لربط الطبيب بطابوره) |
| `isActive` | `boolean` | تفعيل/إيقاف فوري للحساب |
| `lastLogin` / `createdAt` | `datetime` | تواريخ النشاط |

#### 5. `AuditLogEntry` (سجل التدقيق غير القابل للتعديل — Immutable)
| الحقل | النوع | القيود |
|---|---|---|
| `id` | `UUID` | PK |
| `timestamp` | `datetime` | Indexed |
| `userName` / `userRole` | `string` | المستخدم المنفّذ |
| `module` / `action` / `details` | `string` | القسم، الإجراء، والتفاصيل |
| `severity` | `enum` | `info \| warning \| critical \| security` |
| `category` | `enum` | `clinical \| financial \| inventory \| security \| operations` |
| `ipAddress` | `string?` | عنوان IP |

---

### المجموعة الثانية: المرضى والاستقبال والتعاقدات (MPI & Reception)

#### 6. `InsuranceCompany` (شركات التأمين والتعاقدات)
- الحقول: `id (PK)`, `code (UNIQUE)`, `name`, `defaultCoveragePercent (0-100)`, `contractEndDate`, `activePatientsCount (computed)`, `pendingClaimsAmount (decimal)`, `status ('active' | 'suspended')`.

#### 7. `Patient` (السجل الموحد للمريض — Master Patient Index)
| الحقل | النوع | القيود |
|---|---|---|
| `id` | `UUID` | PK |
| `mrn` | `string` | **UNIQUE** تسلسلي تلقائي (`MRN-2026-1001`) |
| `fullName` / `fullNameEn` | `string` | Indexed (يدعم البحث العربي بتجاهل الهمزات) |
| `nationalId` | `string(14)` | **UNIQUE** (يمنع التكرار إجبارياً على مستوى DB + API) |
| `phone` | `string(15)` | Indexed |
| `gender` | `enum` | `male \| female` |
| `age` / `dateOfBirth` | `int / date` | يُستخرج تلقائياً من الرقم القومي مع قابلية التعديل |
| `bloodGroup` | `enum` | `A+ \| A- \| B+ \| B- \| AB+ \| AB- \| O+ \| O- \| غير محدد` |
| `address` | `string` | المحافظة والعنوان |
| `insuranceCompanyId` | `string?` | FK → `InsuranceCompany.id` |
| `insurancePolicyNumber` | `string?` | رقم الكارنيه |
| `insuranceCoveragePercent` | `int` | نسبة التغطية (0–100) |
| `allergies` / `chronicConditions` | `string[] (JSONB)` | الحساسية والأمراض المزمنة (تُستخدم في CDSS) |
| `emergencyContactName` / `emergencyContactPhone` | `string` | جهة الطوارئ |
| `createdAt` | `date` | تاريخ فتح الملف |

#### 8. `PatientAttachment` (مرفقات المريض)
- الحقول: `id (PK)`, `patientId (FK)`, `title`, `category ('بطاقة شخصية' | 'كارنيه تأمين' | 'تحليل خارجي' | 'أشعة خارجية' | 'تقرير طبي')`, `fileName`, `fileSizeKb`, `fileUrl / dataUrl`, `uploadedBy`, `uploadedAt`.

#### 9. `Appointment` (الحجوزات وطابور العيادات)
- الحقول: `id (PK)`, `queueNumber` (مثال `A-01`), `patientId (FK)`, `departmentId (FK)`, `doctorId (FK)`, `date`, `timeSlot`, `visitType ('كشف جديد' | 'استشارة' | 'متابعة' | 'إجراء طبي')`, `status ('booked' | 'arrived' | 'triaged' | 'in_consultation' | 'completed' | 'cancelled')`, `paymentStatus ('paid' | 'unpaid' | 'insurance')`, `fee (decimal)`, `notes?`, `createdAt`.

#### 10. `VitalsRecord` (العلامات الحيوية والفرز)
- الحقول: `id (PK)`, `appointmentId? (FK)`, `patientId (FK)`, `recordedAt`, `recordedBy`, `bpSystolic`, `bpDiastolic`, `heartRate`, `temperature`, `spO2`, `respiratoryRate`, `weightKg`, `heightCm`, `bmi`, `bloodSugar?`, `painScore (0-10)`, `notes?`.

---

### المجموعة الثالثة: الملف الطبي الإلكتروني والتشخيص (EMR, LIS, RIS)

#### 11. `MedicalEncounter` (جلسة الكشف والتشخيص ICD-10)
- الحقول: `id (PK)`, `appointmentId? (FK)`, `patientId (FK)`, `doctorId (FK)`, `departmentId (FK)`, `date`, `chiefComplaint`, `historyOfPresentIllness`, `physicalExam`, `icd10Code` (رئيسي + ثانوي)، `diagnosisEn`, `diagnosisAr`, `treatmentPlan`, `followUpDate?`, `disposition ('discharge' | 'admit_ipd' | 'admit_icu' | 'schedule_or' | 'er_observation')`.
- **كيانات فرعية:**
  - `PrescriptionItem`: `id`, `encounterId (FK)`, `drugId? (FK)`, `drugName`, `genericName`, `dosage`, `frequency`, `duration`, `route`, `instructions`.
  - `DentalToothRecord`: `id`, `encounterId (FK)`, `toothNumber (FDI 11-48)`, `condition ('healthy' | 'caries' | 'filled' | 'crown' | 'root_canal' | 'missing' | 'implant' | 'extraction')`, `notes`.

#### 12. `LabServiceItem` & `LabOrder` & `LabTestResultItem` (المعمل LIS)
- `LabServiceItem`: `code (PK)`, `name`, `category`, `unit`, `referenceRange`, `price (decimal)`.
- `LabOrder`: `id (PK)`, `orderNumber (UNIQUE)`, `barcode (UNIQUE)`, `patientId (FK)`, `doctorId (FK)`, `source ('OPD' | 'ER' | 'IPD' | 'ICU')`, `createdAt`, `priority ('routine' | 'urgent' | 'stat')`, `status ('ordered' | 'sample_collected' | 'in_progress' | 'completed')`, `verifiedBy?`, `verifiedAt?`.
- `LabTestResultItem`: `id (PK)`, `labOrderId (FK)`, `testCode`, `testName`, `category`, `value`, `unit`, `referenceRange`, `flag ('pending' | 'normal' | 'high' | 'low' | 'critical')`, `price`.

#### 13. `RadiologyServiceItem` & `RadiologyOrder` (الأشعة RIS — اختياري بـ Feature Flag)
- `RadiologyServiceItem`: `id (PK)`, `modality ('X-Ray' | 'CT' | 'MRI' | 'Ultrasound' | 'Echo')`, `bodyPart`, `studyName`, `price`.
- `RadiologyOrder`: `id (PK)`, `orderNumber (UNIQUE)`, `patientId (FK)`, `doctorId (FK)`, `source`, `modality`, `bodyPart`, `studyName`, `createdAt`, `priority`, `status ('ordered' | 'scheduled' | 'in_progress' | 'reported')`, `price`, `reportFindings?`, `reportImpression?`, `radiologistName?`, `reportedAt?`.

---

### المجموعة الرابعة: الطوارئ والداخلي والعناية والعمليات والعلاج الطبيعي

#### 14. `EmergencyCase` (قسم الطوارئ ER)
- الحقول: `id (PK)`, `erNumber (UNIQUE)`, `patientId (FK)`, `arrivalTime`, `triageLevel (1..5 ESI)`, `chiefComplaint`, `vitalsSummary`, `bedNumber`, `assignedDoctorId (FK)`, `status ('waiting' | 'in_treatment' | 'observation' | 'admitted' | 'discharged')`, `interventions (string[])`, `dispositionNotes?`.

#### 15. `Bed` (خريطة الأسرة والأجنحة والأدوار)
- الحقول: `id (PK)`, `wardName`, `wardType ('general' | 'private' | 'vip' | 'icu' | 'nicu')`, `floor` (مثال: `الدور 9` للرعاية)، `roomNumber`, `bedNumber (UNIQUE)`, `dailyRate (decimal)`, `status ('available' | 'occupied' | 'cleaning' | 'maintenance')`, `currentAdmissionId? (FK)`.

#### 16. `InpatientAdmission` + `MarOrder` + `ProgressNote` + `IcuMetrics`
- `InpatientAdmission`: `id (PK)`, `admissionNumber (UNIQUE)`, `patientId (FK)`, `bedId (FK)`, `attendingDoctorId (FK)`, `departmentId (FK)`, `admissionDate`, `diagnosis`, `dietaryOrder?`, `status ('admitted' | 'discharged')`, `dischargeDate?`, `dischargeSummary?`.
- `MarOrder`: `id (PK)`, `admissionId (FK)`, `drugName`, `dose`, `scheduleTime`, `administered (bool)`, `administeredBy?`, `administeredAt?`.
- `ProgressNote`: `id (PK)`, `admissionId (FK)`, `timestamp`, `authorName`, `authorRole ('طبيب' | 'تمريض')`, `note`.
- `IcuMetrics` (1:1 مع التنويم في الرعاية): `ventilatorMode`, `fio2Percent`, `peep`, `gcsScore (3-15)`, `intakeMl`, `outputMl`, `heartRate`, `mapPressure`, `spO2`, `alertLevel ('stable' | 'watch' | 'critical')`.

#### 17. `SurgeryCase` (غرف العمليات OR)
- الحقول: `id (PK)`, `surgeryNumber (UNIQUE)`, `patientId (FK)`, `procedureName`, `orRoom`, `surgeonId (FK)`, `anesthesiologistName`, `scheduledDate`, `scheduledTime`, `durationMinutes`, `priority ('elective' | 'urgent' | 'emergency')`, `status ('scheduled' | 'pre_op' | 'in_progress' | 'recovery' | 'completed' | 'cancelled')`, `preOpChecklist (JSONB: consentSigned, fastingConfirmed, labsReviewed, siteMarked, anesthesiaCleared, bloodTyped)`, `postOpNotes?`, `estimatedFee (decimal)`.

#### 18. `PhysioPlan` & `PhysioSessionLog` (العلاج الطبيعي)
- `PhysioPlan`: `id (PK)`, `planNumber (UNIQUE)`, `patientId (FK)`, `referringDoctorId (FK)`, `therapistName`, `diagnosis`, `totalSessions`, `completedSessions`, `sessionPrice`, `status ('active' | 'completed' | 'paused')`, `nextSessionDate`.
- `PhysioSessionLog`: `id (PK)`, `planId (FK)`, `sessionNumber`, `date`, `therapistName`, `modalities`, `painBefore (0-10)`, `painAfter (0-10)`, `notes`.

---

### المجموعة الخامسة: بنك الدم والصيدلية والمخازن (FEFO Multi-Batch)

#### 19. `BloodUnit` & `BloodRequest` (بنك الدم)
- `BloodUnit`: `id (PK)`, `bagNumber (UNIQUE)`, `bloodGroup`, `component ('PRBCs (كريات حمراء)' | 'Whole Blood (دم كامل)' | 'FFP (بلازما)' | 'Platelets (صفائح)')`, `volumeMl`, `donorName`, `donorPhone`, `collectedDate`, `expiryDate`, `screeningStatus ('cleared' | 'pending' | 'quarantine')`, `status ('available' | 'reserved' | 'issued' | 'expired')`.
- `BloodRequest`: `id (PK)`, `requestNumber (UNIQUE)`, `patientId (FK)`, `doctorId (FK)`, `departmentName`, `bloodGroup`, `component`, `unitsRequested`, `priority ('routine' | 'urgent' | 'emergency')`, `status ('requested' | 'cross_matched' | 'issued' | 'cancelled')`, `assignedBagNumber?`, `createdAt`, `notes?`.

#### 20. `PharmacyDrug`, `StockBatch`, `DispenseOrder`, `PharmacyReturn`
- `PharmacyDrug`: `id (PK)`, `code (UNIQUE)`, `brandName`, `genericName`, `category`, `form`, `strength`, `stockQty`, `reorderLevel`, `unitPrice`, `expiryDate`, `batchNumber`, `supplier`.
- `StockBatch` (التشغيلات — مشترك للصيدلية والمخازن): `id (PK)`, `drugId? (FK)`, `supplyId? (FK)`, `batchNumber`, `expiryDate (Indexed للفرز FEFO)`, `quantity`, `receivedDate`, `supplier?`.
- `DispenseOrder`: `id (PK)`, `rxNumber (UNIQUE)`, `patientId (FK)`, `doctorId (FK)`, `createdAt`, `status ('pending' | 'dispensed')`, `items (PrescriptionItem[])`, `totalAmount`, `dispensedBy?`, `dispensedAt?`.
- `PharmacyReturn`: `id (PK)`, `returnNumber (UNIQUE)`, `rxNumber?`, `drugId (FK)`, `drugName`, `quantity`, `refundAmount`, `reason`, `processedBy`, `timestamp`.

#### 21. `MedicalSupplyItem`, `DepartmentRequisition`, `PurchaseOrder`, `StockMovement`
- `MedicalSupplyItem`: `id (PK)`, `sku (UNIQUE)`, `nameAr`, `nameEn`, `category`, `unit`, `stockQty`, `reorderLevel`, `unitCost`, `supplier`, `warehouseLocation` (يدعم المخازن الفرعية مثل: `مخزن الرعاية (الدور التاسع)`، `مخزن العمليات والقسطرة`، `المخزن الرئيسي`، `المعمل`).
- `DepartmentRequisition`: `id (PK)`, `reqNumber (UNIQUE)`, `departmentName`, `requestedBy`, `supplyId (FK)`, `supplyName`, `quantity`, `status ('pending' | 'approved' | 'fulfilled' | 'rejected')`, `createdAt`.
- `PurchaseOrder`: `id (PK)`, `poNumber (UNIQUE)`, `supplier`, `supplyId (FK)`, `supplyName`, `quantity`, `totalCost`, `status ('draft' | 'ordered' | 'received')`, `createdAt`, `expectedDate`.
- `StockMovement`: `id (PK)`, `supplyId (FK)`, `supplyName`, `type ('in' | 'out' | 'adjustment' | 'waste')`, `quantity`, `reference`, `party`, `performedBy`, `timestamp`, `notes?`.

---

### المجموعة السادسة: المالية والخزنة والحسابات العامة والقيود

#### 22. `Invoice` & `InvoiceItem` (الفواتير والخزنة)
- `Invoice`: `id (PK)`, `invoiceNumber (UNIQUE)`, `patientId (FK)`, `doctorId? (FK)`, `appointmentId? (FK)`, `departmentName`, `createdAt`, `subtotal`, `discount`, `insuranceCovered`, `patientDue`, `paidAmount`, `paymentMethod ('cash' | 'card' | 'transfer' | 'insurance' | 'mixed')`, `status ('unpaid' | 'partial' | 'paid')`, `cashierName`.
- `InvoiceItem`: `id (PK)`, `invoiceId (FK)`, `serviceName`, `category ('عيادات' | 'معمل' | 'أشعة' | 'صيدلية' | 'إقامة' | 'عمليات' | 'طوارئ' | 'بنك دم' | 'علاج طبيعي')`, `quantity`, `unitPrice`, `total`.

#### 23. `PettyCashExpense` & `CashierShiftClosure`
- `PettyCashExpense`: `id (PK)`, `title`, `category ('مستلزمات مكتبية' | 'صيانة طارئة' | 'ضيافة' | 'نثريات تشغيل')`, `amount`, `recordedBy`, `timestamp`.
- `CashierShiftClosure`: `id (PK)`, `shiftCode (UNIQUE)`, `closedAt`, `cashierName`, `cashCollected`, `cardCollected`, `transferCollected`, `pettyCashTotal`, `expectedCash`, `actualCountedCash`, `variance`, `notes?`.

#### 24. `JournalEntry` & `JournalLine` (دفتر القيود اليومية — `/accounting`)
- `JournalEntry`: `id (PK)`, `entryNumber (UNIQUE)`, `date`, `description`, `source ('manual' | 'auto_invoice' | 'auto_expense')`, `department`, `createdBy`.
- `JournalLine`: `id (PK)`, `journalEntryId (FK)`, `accountCode`, `accountName`, `debit (decimal)`, `credit (decimal)`, `note?`. *(شرط إلزامي في الباك: `SUM(debit) == SUM(credit) && SUM(debit) > 0`)*.

---

### المجموعة السابعة: الأجهزة الطبية والتعقيم وبلاغات الصيانة والنماذج الإدارية

#### 25. `MedicalEquipment` & `CssdCycle`
- `MedicalEquipment`: `id (PK)`, `assetCode (UNIQUE)`, `name`, `manufacturer`, `serialNumber`, `departmentName`, `location`, `status ('operational' | 'maintenance' | 'faulty')`, `lastPmDate`, `nextPmDate`, `warrantyUntil`, `notes?`.
- `CssdCycle`: `id (PK)`, `cycleNumber (UNIQUE)`, `autoclaveUnit`, `trayName`, `targetDepartment`, `temperatureC`, `durationMinutes`, `biologicalIndicator ('passed' | 'pending' | 'failed')`, `status ('in_cycle' | 'sterile_ready' | 'dispatched')`, `operatorName`, `timestamp`.

#### 26. `MaintenanceTicket` (بلاغات الأعطال والصيانة — `/maintenance`)
- الحقول: `id (PK)`, `ticketNo (UNIQUE)`, `location`, `category ('جهاز طبي' | 'تكييف وكهرباء' | 'كمبيوتر وشبكة IT' | 'سباكة ومرافق' | 'أثاث وغرف')`, `title`, `description`, `priority ('critical' | 'urgent' | 'normal')`, `status ('open' | 'assigned' | 'in_progress' | 'resolved')`, `reportedBy`, `assignedTo`, `slaTarget`, `createdAt`, `resolvedAt?`.

#### 27. `AdminVoucher` (أرشيف الـ 18 نموذجاً إدارياً — `/admin-forms`)
- الحقول: `id (PK)`, `voucherNo (UNIQUE)`, `kind` (أحد الـ 18 نوعاً: `cash_disbursement`, `cash_receipt`, `petty_cash_settlement`, `discount_approval`, `store_release`, `store_addition`, `store_return`, `purchase_request`, `exit_permit`, `leave_request`, `shift_swap`, `admin_memo`, `asset_handover`, `maintenance_order`, `gate_pass`, `patient_transfer`, `lama_form`, `incident_report`)، `title`, `date`, `partyName`, `departmentName`, `amount?`, `orientation ('portrait' | 'landscape')`, `payload (JSONB للتفاصيل وبنود الجدول)`, `summary`, `createdBy`.

---

### المجموعة الثامنة: الموارد البشرية والحضور وأجهزة البصمة

#### 28. `StaffMember`, `BiometricDevice`, `AttendanceLog`, `LeaveRequest`
- `StaffMember`: `id (PK)`, `employeeCode (UNIQUE)`, `name`, `role`, `jobTitle`, `specialty?`, `departmentId (FK)`, `phone`, `email`, `shift`, `scheduleDays (string[])`, `consultationFee`, `doctorSharePercent`, `monthlySalary`, `attendanceStatus ('present' | 'on_leave' | 'off_duty')`, `isActive`.
- `BiometricDevice`: `id (PK)`, `name`, `brand ('ZKTeco' | 'Hikvision' | 'Suprema' | 'Anviz')`, `ipAddress`, `port`, `protocol`, `location`, `status ('online' | 'offline')`, `lastSyncAt`, `enrolledCount`.
- `AttendanceLog`: `id (PK)`, `staffId (FK)`, `staffName`, `employeeCode`, `date`, `shift`, `checkIn?`, `checkOut?`, `lateMinutes`, `overtimeMinutes`, `source ('biometric' | 'manual' | 'csv_import')`, `deviceName?`, `status ('present' | 'late' | 'absent' | 'on_leave')`.
- `LeaveRequest`: `id (PK)`, `staffId (FK)`, `staffName`, `leaveType ('سنوية' | 'مرضية' | 'عارضة' | 'بدون أجر')`, `fromDate`, `toDate`, `days`, `reason`, `status ('pending' | 'approved' | 'rejected')`, `reviewedBy?`.

---

## 4. خريطة جميع نقاط النهاية المطلوبة (23 Controller — ~85 Endpoint)
*(جميع المسارات تبدأ بـ `/api/v1` ومطابقة لملف `src/services/hisApi.ts`)*

| Controller | المسارات (Methods & Endpoints) |
|---|---|
| **1. Auth** | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| **2. Patients** | `GET /patients` (Paged + Fuzzy Arabic search), `GET /patients/{id}`, `POST /patients` (Unique NationalId), `PUT /patients/{id}` |
| **3. Appointments** | `GET /appointments`, `POST /appointments` (توليد رقم دور + فاتورة تلقائية), `PATCH /appointments/{id}/status` |
| **4. Triage** | `POST /triage/vitals`, `GET /triage/patients/{patientId}/vitals` |
| **5. EMR** | `GET /emr/patients/{patientId}/encounters`, `POST /emr/encounters` (يحفظ الكشف + ICD-10 + الروشتة + طلبات المعمل/الأشعة + توجيه Disposition تلقائياً) |
| **6. Emergency** | `GET /emergency/cases`, `POST /emergency/cases`, `PATCH /emergency/cases/{id}/status` (بوابة إخلاء مالي عند `discharged`), `POST /emergency/cases/{id}/transfer-inpatient` |
| **7. Inpatient & Beds** | `GET /inpatient/beds`, `POST /inpatient/beds`, `DELETE /inpatient/beds/{id}`, `PATCH /inpatient/beds/{id}/status`, `PATCH /inpatient/beds/{id}/rate`, `GET /inpatient/admissions`, `POST /inpatient/admissions`, `POST /inpatient/admissions/{id}/transfer-bed`, `POST /inpatient/admissions/{id}/discharge`, `PUT /inpatient/admissions/{id}/icu-metrics` |
| **8. Surgery** | `GET /surgery/cases`, `POST /surgery/cases`, `PATCH /surgery/cases/{id}/status` |
| **9. Laboratory** | `GET /laboratory/catalog`, `POST /laboratory/catalog`, `PATCH /laboratory/catalog/{code}/price`, `GET /laboratory/orders`, `POST /laboratory/orders`, `PATCH /laboratory/orders/{id}/status`, `PUT /laboratory/orders/{id}/results` |
| **10. Radiology** | `GET /radiology/catalog`, `POST /radiology/catalog`, `PATCH /radiology/catalog/{id}/price`, `GET /radiology/orders`, `POST /radiology/orders`, `PUT /radiology/orders/{id}/report` |
| **11. Pharmacy** | `GET /pharmacy/drugs`, `POST /pharmacy/drugs`, `PUT /pharmacy/drugs/{id}`, `POST /pharmacy/drugs/{id}/restock`, `GET /pharmacy/dispense-orders`, `POST /pharmacy/dispense-orders/{id}/dispense` (خصم FEFO + فاتورة) |
| **12. Blood Bank** | `GET /blood-bank/units`, `POST /blood-bank/units`, `GET /blood-bank/requests`, `POST /blood-bank/requests`, `PATCH /blood-bank/requests/{id}/status` |
| **13. Inventory** | `GET /inventory/supplies`, `POST /inventory/supplies`, `GET /inventory/requisitions`, `POST /inventory/requisitions`, `POST /inventory/requisitions/{id}/fulfill`, `GET /inventory/purchase-orders`, `POST /inventory/purchase-orders`, `POST /inventory/purchase-orders/{id}/receive` |
| **14. Assets & CSSD** | `GET /assets/equipment`, `POST /assets/equipment`, `PATCH /assets/equipment/{id}/status`, `POST /assets/equipment/{id}/maintenance`, `GET /assets/cssd-cycles`, `POST /assets/cssd-cycles`, `PATCH /assets/cssd-cycles/{id}/status` |
| **15. Physiotherapy** | `GET /physiotherapy/plans`, `POST /physiotherapy/plans`, `POST /physiotherapy/plans/{planId}/sessions` |
| **16. Billing & Insurance** | `GET /billing/invoices`, `POST /billing/invoices`, `POST /billing/invoices/{id}/pay`, `GET /billing/insurance`, `POST /billing/insurance`, `PUT /billing/insurance/{id}` |
| **17. Accounting** | `GET /accounting/journal-entries`, `POST /accounting/journal-entries`, `GET /accounting/receivables` |
| **18. Maintenance** | `GET /maintenance/tickets`, `POST /maintenance/tickets`, `PATCH /maintenance/tickets/{id}/status` |
| **19. Admin Forms** | `GET /admin-forms/vouchers`, `POST /admin-forms/vouchers` |
| **20. HR & Biometrics** | `GET /hr/staff`, `POST /hr/staff`, `PUT /hr/staff/{id}`, `GET /hr/attendance`, `POST /hr/attendance/punch`, `GET /hr/biometric-devices`, `POST /hr/biometric-devices/{deviceId}/sync` |
| **21. Departments** | `GET /departments`, `POST /departments`, `DELETE /departments/{id}`, `PATCH /departments/{id}/fee` |
| **22. Users & Roles** | `GET /users`, `POST /users`, `PUT /users/{id}`, `PATCH /users/{id}/toggle-active`, `POST /users/{id}/reset-password`, `GET /roles`, `POST /roles`, `PATCH /roles/{id}/permissions`, `PATCH /roles/{id}/routes`, `DELETE /roles/{id}` |
| **23. Reports & Settings** | `GET /reports/ledgers/{type}` (`fromDate`, `toDate`, `departmentId`), `GET /settings/hospital`, `PUT /settings/hospital`, `GET /settings/audit-logs` |

---

## 5. قواعد العمل الإلزامية على الخادم (Server-Side Business Rules)
1. **منع تكرار الرقم القومي (Hard Unique Guard):** أي محاولة `POST /patients` برقم قومي موجود تُرجع `409 Conflict` مع بيانات المريض الحالي (`id`, `mrn`, `fullName`).
2. **الفوترة والقيود التلقائية (Zero Revenue Leakage):**
   - كل خدمة (حجز عيادة، كشف طوارئ، تحليل معمل، صرف روشتة، إقامة داخلية/رعاية، عملية، جلسة علاج طبيعي، كيس دم) تُنشئ/تحدّث `Invoice` تلقائياً وتحسب حصة التأمين (`insuranceCovered`) وحصة المريض (`patientDue`) وتُرحّل قيداً يومياً متزناً في `JournalEntry`.
3. **بوابة الإخلاء المالي للطوارئ والداخلي:** لا يُسمح بتغيير حالة مريض الطوارئ إلى `discharged` إذا كان لديه فاتورة غير مسددة (`status != 'paid'`) إلا بتصريح إداري موثّق في `AuditLogEntry`.
4. **خصم المخزون بنظام FEFO (الأقرب صلاحية أولاً):** عند صرف دواء أو تنفيذ طلب صرف مخزني (بما في ذلك **مخزن الرعاية — الدور التاسع**)، يتم الخصم آلياً من أقدم `StockBatch` غير منتهي الصلاحية وتسجيل `StockMovement`.
5. **سجل التدقيق الإلزامي (Audit Trail):** كل عملية إنشاء/تعديل/حذف/دخول/تحصيل/إقفال وردية/تغيير صلاحيات تُسجّل تلقائياً في `AuditLogEntry` عبر Middleware أو Interceptor.
6. **القنوات اللحظية (SignalR / WebSockets — موصى به):**
   - بث تحديثات الطابور لشاشة النداء `/queue-display`.
   - بث إنذارات `Code RRT / NEWS2 >= 7` لحظياً لفريق العناية المركزة.
   - بث بلاغات الأعطال الحرجة `/maintenance` للمهندس المختص.
