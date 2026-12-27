using System.Text.Json;
using AmanHis.Api.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace AmanHis.Api.Data;

public class AmanHisDbContext(DbContextOptions<AmanHisDbContext> options) : DbContext(options)
{
    // Core & Security
    public DbSet<HospitalSettings> HospitalSettings => Set<HospitalSettings>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<RoleDefinition> Roles => Set<RoleDefinition>();
    public DbSet<SystemUser> SystemUsers => Set<SystemUser>();
    public DbSet<AuditLogEntry> AuditLogs => Set<AuditLogEntry>();

    // Patients & Outpatient
    public DbSet<InsuranceCompany> InsuranceCompanies => Set<InsuranceCompany>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<PatientAttachment> PatientAttachments => Set<PatientAttachment>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<VitalsRecord> Vitals => Set<VitalsRecord>();

    // Clinical EMR & Diagnostics
    public DbSet<MedicalEncounter> Encounters => Set<MedicalEncounter>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();
    public DbSet<DentalToothRecord> DentalToothRecords => Set<DentalToothRecord>();
    public DbSet<LabServiceItem> LabCatalog => Set<LabServiceItem>();
    public DbSet<LabOrder> LabOrders => Set<LabOrder>();
    public DbSet<LabTestResultItem> LabTestResults => Set<LabTestResultItem>();
    public DbSet<RadiologyServiceItem> RadiologyCatalog => Set<RadiologyServiceItem>();
    public DbSet<RadiologyOrder> RadiologyOrders => Set<RadiologyOrder>();

    // Acute Care, Inpatient, ICU, OR & Physio
    public DbSet<EmergencyCase> EmergencyCases => Set<EmergencyCase>();
    public DbSet<Bed> Beds => Set<Bed>();
    public DbSet<InpatientAdmission> Admissions => Set<InpatientAdmission>();
    public DbSet<MarOrder> MarOrders => Set<MarOrder>();
    public DbSet<ProgressNote> ProgressNotes => Set<ProgressNote>();
    public DbSet<SurgeryCase> Surgeries => Set<SurgeryCase>();
    public DbSet<PhysioPlan> PhysioPlans => Set<PhysioPlan>();
    public DbSet<PhysioSessionLog> PhysioSessions => Set<PhysioSessionLog>();

    // Blood Bank, Pharmacy & Medical Stores
    public DbSet<BloodUnit> BloodUnits => Set<BloodUnit>();
    public DbSet<BloodRequest> BloodRequests => Set<BloodRequest>();
    public DbSet<PharmacyDrug> Drugs => Set<PharmacyDrug>();
    public DbSet<StockBatch> StockBatches => Set<StockBatch>();
    public DbSet<DispenseOrder> DispenseOrders => Set<DispenseOrder>();
    public DbSet<PharmacyReturn> PharmacyReturns => Set<PharmacyReturn>();
    public DbSet<MedicalSupplyItem> MedicalSupplies => Set<MedicalSupplyItem>();
    public DbSet<DepartmentRequisition> Requisitions => Set<DepartmentRequisition>();
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();

    // Finance, Cashier & Accounting
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<PettyCashExpense> PettyCashExpenses => Set<PettyCashExpense>();
    public DbSet<CashierShiftClosure> ShiftClosures => Set<CashierShiftClosure>();
    public DbSet<JournalEntry> JournalEntries => Set<JournalEntry>();
    public DbSet<JournalLine> JournalLines => Set<JournalLine>();

    // Assets, CSSD, Maintenance & Admin Forms
    public DbSet<MedicalEquipment> Equipment => Set<MedicalEquipment>();
    public DbSet<CssdCycle> CssdCycles => Set<CssdCycle>();
    public DbSet<MaintenanceTicket> MaintenanceTickets => Set<MaintenanceTicket>();
    public DbSet<AdminVoucher> AdminVouchers => Set<AdminVoucher>();

    // HR & Biometrics
    public DbSet<StaffMember> Staff => Set<StaffMember>();
    public DbSet<BiometricDevice> BiometricDevices => Set<BiometricDevice>();
    public DbSet<AttendanceLog> AttendanceLogs => Set<AttendanceLog>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var jsonOpts = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var stringListConverter = new ValueConverter<List<string>, string>(
            v => JsonSerializer.Serialize(v, jsonOpts),
            v => string.IsNullOrWhiteSpace(v) ? new List<string>() : (JsonSerializer.Deserialize<List<string>>(v, jsonOpts) ?? new List<string>())
        );
        var stringListComparer = new ValueComparer<List<string>>(
            (c1, c2) => c1 != null && c2 != null && c1.SequenceEqual(c2),
            c => c.Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
            c => c.ToList()
        );

        // Apply decimal(14,2) to ALL decimal properties across all entities
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var prop in entityType.GetProperties())
            {
                if (prop.ClrType == typeof(decimal) || prop.ClrType == typeof(decimal?))
                {
                    prop.SetPrecision(14);
                    prop.SetScale(2);
                }
            }
        }

        // Owned complex value objects
        modelBuilder.Entity<RoleDefinition>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.AllowedRoutes).HasConversion(stringListConverter, stringListComparer);
            e.OwnsOne(x => x.Permissions);
        });

        modelBuilder.Entity<Department>().HasIndex(x => x.Code).IsUnique();

        modelBuilder.Entity<SystemUser>(e =>
        {
            e.HasIndex(x => x.Username).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
        });

        modelBuilder.Entity<InsuranceCompany>().HasIndex(x => x.Code).IsUnique();

        modelBuilder.Entity<Patient>(e =>
        {
            e.HasIndex(x => x.Mrn).IsUnique();
            e.HasIndex(x => x.NationalId).IsUnique();
            e.HasIndex(x => x.Phone);
            e.Property(x => x.Allergies).HasConversion(stringListConverter, stringListComparer);
            e.Property(x => x.ChronicConditions).HasConversion(stringListConverter, stringListComparer);
        });

        modelBuilder.Entity<EmergencyCase>(e =>
        {
            e.HasIndex(x => x.ErNumber).IsUnique();
            e.Property(x => x.Interventions).HasConversion(stringListConverter, stringListComparer);
        });

        modelBuilder.Entity<Bed>().HasIndex(x => x.BedNumber).IsUnique();

        modelBuilder.Entity<InpatientAdmission>(e =>
        {
            e.HasIndex(x => x.AdmissionNumber).IsUnique();
            e.OwnsOne(x => x.IcuMetrics);
            e.HasMany(x => x.MarOrders).WithOne().HasForeignKey(x => x.AdmissionId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.ProgressNotes).WithOne().HasForeignKey(x => x.AdmissionId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SurgeryCase>(e =>
        {
            e.HasIndex(x => x.SurgeryNumber).IsUnique();
            e.OwnsOne(x => x.PreOpChecklist);
        });

        modelBuilder.Entity<MedicalEncounter>(e =>
        {
            e.HasMany(x => x.Prescriptions).WithOne().HasForeignKey(x => x.EncounterId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.DentalRecords).WithOne().HasForeignKey(x => x.EncounterId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<LabOrder>(e =>
        {
            e.HasIndex(x => x.OrderNumber).IsUnique();
            e.HasIndex(x => x.Barcode).IsUnique();
            e.HasMany(x => x.Tests).WithOne().HasForeignKey(x => x.LabOrderId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RadiologyOrder>().HasIndex(x => x.OrderNumber).IsUnique();

        modelBuilder.Entity<PharmacyDrug>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.HasMany(x => x.Batches).WithOne().HasForeignKey(x => x.DrugId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DispenseOrder>(e =>
        {
            e.HasIndex(x => x.RxNumber).IsUnique();
            e.HasMany(x => x.Items).WithOne().HasForeignKey(x => x.DispenseOrderId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<MedicalSupplyItem>(e =>
        {
            e.HasIndex(x => x.Sku).IsUnique();
            e.HasMany(x => x.Batches).WithOne().HasForeignKey(x => x.SupplyId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<BloodUnit>().HasIndex(x => x.BagNumber).IsUnique();
        modelBuilder.Entity<BloodRequest>().HasIndex(x => x.RequestNumber).IsUnique();
        modelBuilder.Entity<DepartmentRequisition>().HasIndex(x => x.ReqNumber).IsUnique();
        modelBuilder.Entity<PurchaseOrder>().HasIndex(x => x.PoNumber).IsUnique();
        modelBuilder.Entity<PharmacyReturn>().HasIndex(x => x.ReturnNumber).IsUnique();

        modelBuilder.Entity<Invoice>(e =>
        {
            e.HasIndex(x => x.InvoiceNumber).IsUnique();
            e.HasMany(x => x.Items).WithOne().HasForeignKey(x => x.InvoiceId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<JournalEntry>(e =>
        {
            e.HasIndex(x => x.EntryNumber).IsUnique();
            e.HasMany(x => x.Lines).WithOne().HasForeignKey(x => x.JournalEntryId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PhysioPlan>(e =>
        {
            e.HasIndex(x => x.PlanNumber).IsUnique();
            e.HasMany(x => x.Sessions).WithOne().HasForeignKey(x => x.PlanId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<MedicalEquipment>().HasIndex(x => x.AssetCode).IsUnique();
        modelBuilder.Entity<CssdCycle>().HasIndex(x => x.CycleNumber).IsUnique();
        modelBuilder.Entity<MaintenanceTicket>().HasIndex(x => x.TicketNo).IsUnique();
        modelBuilder.Entity<AdminVoucher>().HasIndex(x => x.VoucherNo).IsUnique();
        modelBuilder.Entity<CashierShiftClosure>().HasIndex(x => x.ShiftCode).IsUnique();

        modelBuilder.Entity<StaffMember>(e =>
        {
            e.HasIndex(x => x.EmployeeCode).IsUnique();
            e.Property(x => x.ScheduleDays).HasConversion(stringListConverter, stringListComparer);
        });

        modelBuilder.Entity<AuditLogEntry>().HasIndex(x => x.Timestamp);
        modelBuilder.Entity<AttendanceLog>().HasIndex(x => new { x.StaffId, x.Date });
    }
}
