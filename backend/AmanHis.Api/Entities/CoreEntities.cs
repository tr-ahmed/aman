using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class HospitalSettings
{
    [Key]
    public int Id { get; set; }
    public string NameAr { get; set; } = "مستشفى أمان الحياة";
    public string NameEn { get; set; } = "Aman El-Hayat Medical Center";
    public string TaglineAr { get; set; } = "رعاية طبية متكاملة بأعلى معايير الجودة والأمان";
    public string Phone { get; set; } = "01025220512";
    public string Hotline { get; set; } = "01101533999";
    public string Address { get; set; } = "بني سويف برج الحياة أمام معرض شباب مصر";
    public string Email { get; set; } = "info@aman-elhayat.eg";
    public string LicenseNumber { get; set; } = "MOH-EG-2026-4419";
    public string TaxNumber { get; set; } = "412-889-104";
    public string Currency { get; set; } = "ج.م";
}

public class Department
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string Type { get; set; } = "clinic"; // clinic | emergency | inpatient | icu | or | diagnostic | pharmacy | admin
    public string Floor { get; set; } = string.Empty;
    public string RoomRange { get; set; } = string.Empty;
    public string HeadDoctorName { get; set; } = string.Empty;
    public decimal DefaultFee { get; set; }
    public bool IsActive { get; set; } = true;
}

public class RolePermissions
{
    public bool View { get; set; } = true;
    public bool Create { get; set; } = true;
    public bool Edit { get; set; }
    public bool Delete { get; set; }
    public bool Print { get; set; } = true;
    public bool Export { get; set; }
}

public class RoleDefinition
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string Code { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public bool IsSystemRole { get; set; }
    public List<string> AllowedRoutes { get; set; } = [];
    public RolePermissions Permissions { get; set; } = new();
}

public class SystemUser
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(64)]
    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    [MaxLength(128)]
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    [System.Text.Json.Serialization.JsonIgnore]
    public string PasswordHash { get; set; } = string.Empty;
    public string RoleId { get; set; } = "reception";
    public string? DepartmentId { get; set; }
    public string? DoctorId { get; set; }
    public bool IsActive { get; set; } = true;
    public string LastLogin { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
}

public class AuditLogEntry
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string UserName { get; set; } = string.Empty;
    public string UserRole { get; set; } = "admin";
    public string Module { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public string? Severity { get; set; } = "info"; // info | warning | critical | security
    public string? Category { get; set; } = "operations"; // clinical | financial | inventory | security | operations
    public string? IpAddress { get; set; }
}
