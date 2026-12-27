using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class MedicalEquipment
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string AssetCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Manufacturer { get; set; } = string.Empty;
    public string SerialNumber { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Status { get; set; } = "operational"; // operational | maintenance | faulty
    public string LastPmDate { get; set; } = string.Empty;
    public string NextPmDate { get; set; } = string.Empty;
    public string WarrantyUntil { get; set; } = string.Empty;
    public string? Notes { get; set; }
}

public class CssdCycle
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string CycleNumber { get; set; } = string.Empty;
    public string AutoclaveUnit { get; set; } = string.Empty;
    public string TrayName { get; set; } = string.Empty;
    public string TargetDepartment { get; set; } = string.Empty;
    public int TemperatureC { get; set; } = 134;
    public int DurationMinutes { get; set; } = 45;
    public string BiologicalIndicator { get; set; } = "pending"; // passed | pending | failed
    public string Status { get; set; } = "in_cycle"; // in_cycle | sterile_ready | dispatched
    public string OperatorName { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class MaintenanceTicket
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string TicketNo { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Category { get; set; } = "جهاز طبي";
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Priority { get; set; } = "normal"; // critical | urgent | normal
    public string Status { get; set; } = "assigned"; // open | assigned | in_progress | resolved
    public string ReportedBy { get; set; } = string.Empty;
    public string AssignedTo { get; set; } = string.Empty;
    public string SlaTarget { get; set; } = "4 ساعات";
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string? ResolvedAt { get; set; }
}

public class AdminVoucher
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string VoucherNo { get; set; } = string.Empty;
    public string Kind { get; set; } = "cash_disbursement";
    public string Title { get; set; } = string.Empty;
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string PartyName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public decimal? Amount { get; set; }
    public string Orientation { get; set; } = "portrait";
    public string Summary { get; set; } = string.Empty;
    public string? PayloadJson { get; set; }
    public string CreatedBy { get; set; } = string.Empty;
}
