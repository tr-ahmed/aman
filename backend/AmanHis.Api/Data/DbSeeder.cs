using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AmanHisDbContext db)
    {
        if (!await db.HospitalSettings.AnyAsync())
        {
            db.HospitalSettings.Add(new HospitalSettings());
        }

        if (!await db.Roles.AnyAsync())
        {
            db.Roles.AddRange(
                new RoleDefinition
                {
                    Id = "admin", Code = "ADMIN", NameAr = "مدير النظام", IsSystemRole = true,
                    Description = "صلاحيات كاملة لإدارة جميع أقسام المستشفى والمالية والأمان",
                    AllowedRoutes = ["/", "/command-center", "/reception", "/queue-display", "/patients", "/triage", "/clinics", "/emergency", "/inpatient", "/icu", "/surgery", "/laboratory", "/radiology", "/pharmacy", "/blood-bank", "/inventory", "/assets", "/physiotherapy", "/billing", "/accounting", "/maintenance", "/hr", "/reports", "/admin-forms", "/users", "/audit", "/settings"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Delete = true, Print = true, Export = true }
                },
                new RoleDefinition
                {
                    Id = "reception", Code = "RECEPTION", NameAr = "الاستقبال والحجز", IsSystemRole = true,
                    Description = "تسجيل المرضى وحجز العيادات والطابور",
                    AllowedRoutes = ["/", "/reception", "/queue-display", "/patients", "/maintenance"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "nurse", Code = "NURSE", NameAr = "التمريض والفرز", IsSystemRole = true,
                    Description = "العلامات الحيوية والداخلي والرعاية المركزة",
                    AllowedRoutes = ["/", "/triage", "/inpatient", "/icu", "/patients", "/blood-bank", "/inventory", "/maintenance"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "doctor", Code = "DOCTOR", NameAr = "طبيب عيادات", IsSystemRole = true,
                    Description = "العيادات والملف الطبي والروشتة والعمليات",
                    AllowedRoutes = ["/", "/clinics", "/patients", "/inpatient", "/icu", "/surgery", "/laboratory", "/blood-bank", "/maintenance"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "emergency", Code = "EMERGENCY", NameAr = "طبيب طوارئ", IsSystemRole = true,
                    Description = "إدارة حالات الطوارئ والفرز الحرج",
                    AllowedRoutes = ["/", "/emergency", "/triage", "/patients", "/laboratory", "/blood-bank", "/inpatient", "/icu"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "lab", Code = "LAB", NameAr = "المعمل (LIS)", IsSystemRole = true,
                    Description = "إدارة طلبات المعمل واعتماد النتائج",
                    AllowedRoutes = ["/", "/laboratory", "/blood-bank", "/patients"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "radiology", Code = "RADIOLOGY", NameAr = "الأشعة (RIS)", IsSystemRole = true,
                    Description = "إدارة طلبات وتقارير الأشعة",
                    AllowedRoutes = ["/", "/radiology", "/assets", "/patients"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "pharmacy", Code = "PHARMACY", NameAr = "الصيدلية والمخازن", IsSystemRole = true,
                    Description = "صرف الروشتات وإدارة التشغيلات والمخازن",
                    AllowedRoutes = ["/", "/pharmacy", "/inventory", "/patients"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true }
                },
                new RoleDefinition
                {
                    Id = "cashier", Code = "CASHIER", NameAr = "الخزنة والحسابات", IsSystemRole = true,
                    Description = "الفواتير والتحصيل والقيود اليومية والمديونيات",
                    AllowedRoutes = ["/", "/billing", "/accounting", "/inventory", "/patients", "/reports", "/maintenance"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true, Export = true }
                },
                new RoleDefinition
                {
                    Id = "hr", Code = "HR", NameAr = "الموارد البشرية", IsSystemRole = true,
                    Description = "شؤون العاملين والحضور وأجهزة البصمة والرواتب",
                    AllowedRoutes = ["/", "/hr", "/assets", "/reports"],
                    Permissions = new RolePermissions { View = true, Create = true, Edit = true, Print = true, Export = true }
                }
            );
        }

        if (!await db.Departments.AnyAsync())
        {
            db.Departments.AddRange(
                new Department { Id = "dept-im", Code = "IM", NameAr = "عيادة الباطنة", NameEn = "Internal Medicine", Type = "clinic", Floor = "الدور الأول", RoomRange = "101-102", HeadDoctorName = "د. أحمد الشافعي", DefaultFee = 350 },
                new Department { Id = "dept-cardio", Code = "CD", NameAr = "عيادة أمراض القلب", NameEn = "Cardiology", Type = "clinic", Floor = "الدور الأول", RoomRange = "103-104", HeadDoctorName = "د. محمد مدحت", DefaultFee = 450 },
                new Department { Id = "dept-cath", Code = "CATH", NameAr = "وحدة القسطرة القلبية (Cath Lab)", NameEn = "Cardiac Catheterization Lab", Type = "clinic", Floor = "الدور السادس — القسطرة", RoomRange = "CATH-01", HeadDoctorName = "د. محمد مدحت", DefaultFee = 600 },
                new Department { Id = "dept-endoscopy", Code = "END", NameAr = "وحدة المناظير (Endoscopy)", NameEn = "GI Endoscopy Unit", Type = "clinic", Floor = "الدور الثاني — المناظير", RoomRange = "END-01-02", HeadDoctorName = "د. عمرو عبد العزيز", DefaultFee = 500 },
                new Department { Id = "dept-dental", Code = "DN", NameAr = "عيادة الأسنان", NameEn = "Dental", Type = "clinic", Floor = "الدور الأول", RoomRange = "107-108", HeadDoctorName = "د. مريم نصار", DefaultFee = 300 },
                new Department { Id = "dept-ortho", Code = "OR", NameAr = "عيادة العظام", NameEn = "Orthopedics", Type = "clinic", Floor = "الدور الثاني", RoomRange = "204-205", HeadDoctorName = "د. وائل عبد الفتاح", DefaultFee = 400 },
                new Department { Id = "dept-obgyn", Code = "OB", NameAr = "عيادة النساء والتوليد", NameEn = "OB/GYN", Type = "clinic", Floor = "الدور الثاني", RoomRange = "207-208", HeadDoctorName = "د. داليا حسني", DefaultFee = 380 },
                new Department { Id = "dept-er", Code = "ER", NameAr = "قسم الطوارئ والاستقبال الحرج", NameEn = "Emergency Room", Type = "emergency", Floor = "الدور الأرضي", RoomRange = "ER-01-08", HeadDoctorName = "د. كريم حسام", DefaultFee = 400 },
                new Department { Id = "dept-ipd", Code = "IPD", NameAr = "الأقسام الداخلية والإقامة", NameEn = "Inpatient Wards", Type = "inpatient", Floor = "الدور الثالث والرابع", RoomRange = "301-412", HeadDoctorName = "د. محمود العطار", DefaultFee = 1800 },
                new Department { Id = "dept-icu", Code = "ICU", NameAr = "الرعاية المركزة (الدور التاسع)", NameEn = "ICU — 9th Floor & NICU", Type = "icu", Floor = "الدور التاسع", RoomRange = "ICU-01-06", HeadDoctorName = "د. هشام زايد", DefaultFee = 4500 },
                new Department { Id = "dept-surg", Code = "SUR", NameAr = "غرف العمليات والجراحة", NameEn = "Operating Rooms", Type = "or", Floor = "الدور الخامس", RoomRange = "OR-1-4", HeadDoctorName = "د. شادي علام", DefaultFee = 12000 },
                new Department { Id = "dept-lab", Code = "LAB", NameAr = "المعمل المركزي (LIS)", NameEn = "Central Laboratory", Type = "diagnostic", Floor = "الدور الأرضي", RoomRange = "L01-L04", HeadDoctorName = "د. منى فؤاد", DefaultFee = 0 },
                new Department { Id = "dept-pharm", Code = "PHM", NameAr = "الصيدلية الإكلينيكية والمخازن", NameEn = "Hospital Pharmacy", Type = "pharmacy", Floor = "الدور الأرضي", RoomRange = "P01", HeadDoctorName = "د. يارا نبيل", DefaultFee = 0 }
            );
        }

        if (!await db.SystemUsers.AnyAsync())
        {
            var defaultHash = PasswordHasher.Hash("123456");
            db.SystemUsers.AddRange(
                new SystemUser { Id = "u-admin", Username = "admin", Email = "admin@aman-elhayat.eg", FullName = "د. طارق المنصوري", Title = "المدير العام للمستشفى", Phone = "01025220512", RoleId = "admin", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-reception", Username = "reception", Email = "reception@aman-elhayat.eg", FullName = "أ. سارة محمود", Title = "مشرفة الاستقبال والحجز", Phone = "01016677889", RoleId = "reception", DepartmentId = "dept-im", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-nurse", Username = "nursing", Email = "nursing@aman-elhayat.eg", FullName = "م. نهى عبد الرحمن", Title = "رئيسة تمريض الفرز والعيادات", Phone = "01112233445", RoleId = "nurse", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-doctor", Username = "a.elshafei", Email = "a.elshafei@aman-elhayat.eg", FullName = "د. أحمد الشافعي", Title = "استشاري الباطنة العامة", Phone = "01001122334", RoleId = "doctor", DepartmentId = "dept-im", DoctorId = "st-doc-1", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-cardio", Username = "m.medhat", Email = "m.medhat@aman-elhayat.eg", FullName = "د. محمد مدحت", Title = "استشاري أمراض القلب والقسطرة", Phone = "01002233445", RoleId = "doctor", DepartmentId = "dept-cardio", DoctorId = "st-doc-2", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-er", Username = "er", Email = "er@aman-elhayat.eg", FullName = "د. كريم حسام", Title = "أخصائي طب الطوارئ", Phone = "01006677889", RoleId = "emergency", DepartmentId = "dept-er", DoctorId = "st-doc-6", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-lab", Username = "lab", Email = "lab@aman-elhayat.eg", FullName = "د. منى فؤاد", Title = "استشاري التحاليل الطبية", Phone = "01223344556", RoleId = "lab", DepartmentId = "dept-lab", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-pharm", Username = "pharmacy", Email = "pharmacy@aman-elhayat.eg", FullName = "د. يارا نبيل", Title = "مديرة الصيدلية الإكلينيكية", Phone = "01115566778", RoleId = "pharmacy", DepartmentId = "dept-pharm", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-cashier", Username = "billing", Email = "billing@aman-elhayat.eg", FullName = "أ. عمرو جمال", Title = "مسؤول الخزنة والحسابات", Phone = "01017788990", RoleId = "cashier", PasswordHash = defaultHash, IsActive = true },
                new SystemUser { Id = "u-hr", Username = "hr", Email = "hr@aman-elhayat.eg", FullName = "أ. هبة إبراهيم", Title = "مديرة الموارد البشرية", Phone = "01018899001", RoleId = "hr", PasswordHash = defaultHash, IsActive = true }
            );
        }

        if (!await db.Staff.AnyAsync())
        {
            db.Staff.AddRange(
                new StaffMember { Id = "st-doc-1", EmployeeCode = "DOC-101", Name = "د. أحمد الشافعي", Role = "doctor", JobTitle = "استشاري الباطنة", Specialty = "الباطنة", DepartmentId = "dept-im", Phone = "01001122334", Email = "a.elshafei@aman-elhayat.eg", ConsultationFee = 350, DoctorSharePercent = 60, MonthlySalary = 18000, ScheduleDays = ["السبت", "الأحد", "الثلاثاء", "الخميس"] },
                new StaffMember { Id = "st-doc-2", EmployeeCode = "DOC-102", Name = "د. محمد مدحت", Role = "doctor", JobTitle = "استشاري أمراض القلب والقسطرة", Specialty = "أمراض القلب والقسطرة", DepartmentId = "dept-cardio", Phone = "01002233445", Email = "m.medhat@aman-elhayat.eg", ConsultationFee = 450, DoctorSharePercent = 65, MonthlySalary = 25000, ScheduleDays = ["السبت", "الأحد", "الإثنين", "الأربعاء"] },
                new StaffMember { Id = "st-doc-6", EmployeeCode = "DOC-106", Name = "د. كريم حسام", Role = "emergency", JobTitle = "أخصائي طب الطوارئ", Specialty = "طوارئ", DepartmentId = "dept-er", Phone = "01006677889", Email = "k.hossam@aman-elhayat.eg", ConsultationFee = 400, DoctorSharePercent = 50, MonthlySalary = 17000, ScheduleDays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء"] },
                new StaffMember { Id = "st-doc-8", EmployeeCode = "DOC-108", Name = "د. هشام زايد", Role = "doctor", JobTitle = "استشاري الرعاية المركزة", Specialty = "رعاية مركزة", DepartmentId = "dept-icu", Phone = "01008899001", Email = "h.zayed@aman-elhayat.eg", ConsultationFee = 500, DoctorSharePercent = 55, MonthlySalary = 24000, ScheduleDays = ["السبت", "الأحد", "الإثنين", "الثلاثاء"] }
            );
        }

        if (!await db.InsuranceCompanies.AnyAsync())
        {
            db.InsuranceCompanies.AddRange(
                new InsuranceCompany { Id = "ins-1", Code = "AXA-EG", Name = "أكسا للتأمين الطبي (AXA)", DefaultCoveragePercent = 80, ContractEndDate = "2027-06-30", ActivePatientsCount = 342, PendingClaimsAmount = 148500, Status = "active" },
                new InsuranceCompany { Id = "ins-2", Code = "MET-EG", Name = "ميتلايف للتأمين (MetLife)", DefaultCoveragePercent = 85, ContractEndDate = "2027-03-31", ActivePatientsCount = 218, PendingClaimsAmount = 96200, Status = "active" },
                new InsuranceCompany { Id = "ins-3", Code = "BUPA-EG", Name = "بوبا مصر (Bupa Global)", DefaultCoveragePercent = 90, ContractEndDate = "2027-12-31", ActivePatientsCount = 129, PendingClaimsAmount = 112400, Status = "active" }
            );
        }

        if (!await db.Beds.AnyAsync())
        {
            db.Beds.AddRange(
                new Bed { Id = "bed-301a", WardName = "جناح الباطنة - الدور الثالث", WardType = "general", Floor = "الدور 3", RoomNumber = "301", BedNumber = "301-A", DailyRate = 1200, Status = "available" },
                new Bed { Id = "bed-302", WardName = "غرف خاصة - الدور الثالث", WardType = "private", Floor = "الدور 3", RoomNumber = "302", BedNumber = "302-P", DailyRate = 2400, Status = "available" },
                new Bed { Id = "bed-401", WardName = "أجنحة VIP - الدور الرابع", WardType = "vip", Floor = "الدور 4", RoomNumber = "401", BedNumber = "401-VIP", DailyRate = 4200, Status = "available" },
                new Bed { Id = "bed-icu-1", WardName = "الرعاية المركزة (ICU) — الدور التاسع", WardType = "icu", Floor = "الدور 9", RoomNumber = "ICU-1", BedNumber = "ICU-01", DailyRate = 5200, Status = "available" },
                new Bed { Id = "bed-icu-2", WardName = "الرعاية المركزة (ICU) — الدور التاسع", WardType = "icu", Floor = "الدور 9", RoomNumber = "ICU-2", BedNumber = "ICU-02", DailyRate = 5200, Status = "available" },
                new Bed { Id = "bed-nicu-1", WardName = "حضّانات الأطفال (NICU) — الدور التاسع", WardType = "nicu", Floor = "الدور 9", RoomNumber = "NICU-1", BedNumber = "NICU-01", DailyRate = 3800, Status = "available" }
            );
        }

        if (!await db.LabCatalog.AnyAsync())
        {
            db.LabCatalog.AddRange(
                new LabServiceItem { Code = "CBC-HGB", Name = "Hemoglobin (CBC)", Category = "Hematology", Unit = "g/dL", ReferenceRange = "12.0 - 16.5", Price = 180 },
                new LabServiceItem { Code = "HBA1C", Name = "HbA1c (Glycated Hemoglobin)", Category = "Chemistry", Unit = "%", ReferenceRange = "4.0 - 5.6", Price = 240 },
                new LabServiceItem { Code = "FBS", Name = "Fasting Blood Glucose", Category = "Chemistry", Unit = "mg/dL", ReferenceRange = "70 - 99", Price = 85 },
                new LabServiceItem { Code = "CREAT", Name = "Serum Creatinine", Category = "Renal", Unit = "mg/dL", ReferenceRange = "0.7 - 1.3", Price = 110 },
                new LabServiceItem { Code = "LIPID-LDL", Name = "LDL Cholesterol", Category = "Lipid Profile", Unit = "mg/dL", ReferenceRange = "< 100", Price = 160 },
                new LabServiceItem { Code = "TROP-I", Name = "High-Sensitivity Troponin I", Category = "Cardiac", Unit = "ng/L", ReferenceRange = "< 14", Price = 420 }
            );
        }

        if (!await db.MedicalSupplies.AnyAsync())
        {
            db.MedicalSupplies.AddRange(
                new MedicalSupplyItem { Id = "sup-1", Sku = "SUP-101", NameAr = "كانيولا وريدية مقاس 20G", NameEn = "IV Cannula 20G", Category = "مستهلكات تمريض", Unit = "عبوة", StockQty = 42, ReorderLevel = 15, UnitCost = 340, Supplier = "الجمهورية للمستلزمات الطبية", WarehouseLocation = "المخزن الرئيسي - رف 02" },
                new MedicalSupplyItem { Id = "sup-icu-1", Sku = "ICU-201", NameAr = "قسطرة وريدية مركزية ثلاثية CVC", NameEn = "Central Venous Catheter 7Fr", Category = "مستهلكات تمريض", Unit = "طقم", StockQty = 18, ReorderLevel = 10, UnitCost = 890, Supplier = "بي براون مصر", WarehouseLocation = "مخزن الرعاية (الدور التاسع) - رف 01" },
                new MedicalSupplyItem { Id = "sup-cath-1", Sku = "CATH-301", NameAr = "دعامة قلبية دوائية DES Stent", NameEn = "Drug-Eluting Coronary Stent", Category = "مستلزمات جراحية", Unit = "قطعة", StockQty = 8, ReorderLevel = 5, UnitCost = 14500, Supplier = "أبوت فارما مصر", WarehouseLocation = "مخزن العمليات والقسطرة - خزانة القسطرة" }
            );
        }

        if (!await db.BiometricDevices.AnyAsync())
        {
            db.BiometricDevices.AddRange(
                new BiometricDevice { Id = "bio-1", Name = "بصمة المدخل الرئيسي — الاستقبال", Brand = "ZKTeco", IpAddress = "192.168.1.201", Port = 4370, Protocol = "TCP/IP (ZK ADMS)", Location = "الدور الأرضي", Status = "online", EnrolledCount = 48 },
                new BiometricDevice { Id = "bio-2", Name = "بصمة الرعاية المركزة — الدور التاسع", Brand = "Hikvision", IpAddress = "192.168.1.209", Port = 8000, Protocol = "REST Webhook", Location = "الدور التاسع", Status = "online", EnrolledCount = 24 }
            );
        }

        await db.SaveChangesAsync();
    }
}
