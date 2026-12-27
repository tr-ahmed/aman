using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class StaffMember
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string EmployeeCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = "doctor";
    public string JobTitle { get; set; } = string.Empty;
    public string? Specialty { get; set; }
    public string DepartmentId { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Shift { get; set; } = "صباحي (8ص - 4م)";
    public List<string> ScheduleDays { get; set; } = [];
    public decimal ConsultationFee { get; set; }
    public int DoctorSharePercent { get; set; }
    public decimal MonthlySalary { get; set; }
    public string AttendanceStatus { get; set; } = "present"; // present | on_leave | off_duty
    public bool IsActive { get; set; } = true;
}

public class BiometricDevice
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string Brand { get; set; } = "ZKTeco";
    public string IpAddress { get; set; } = string.Empty;
    public int Port { get; set; } = 4370;
    public string Protocol { get; set; } = "TCP/IP (ZK ADMS)";
    public string Location { get; set; } = string.Empty;
    public string Status { get; set; } = "online";
    public string LastSyncAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public int EnrolledCount { get; set; }
}

public class AttendanceLog
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string StaffId { get; set; } = string.Empty;
    public string StaffName { get; set; } = string.Empty;
    public string EmployeeCode { get; set; } = string.Empty;
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string Shift { get; set; } = "صباحي (8ص - 4م)";
    public string? CheckIn { get; set; }
    public string? CheckOut { get; set; }
    public int LateMinutes { get; set; }
    public int OvertimeMinutes { get; set; }
    public string Source { get; set; } = "biometric"; // biometric | manual | csv_import
    public string? DeviceName { get; set; }
    public string Status { get; set; } = "present"; // present | late | absent | on_leave
}

public class LeaveRequest
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string StaffId { get; set; } = string.Empty;
    public string StaffName { get; set; } = string.Empty;
    public string LeaveType { get; set; } = "سنوية";
    public string FromDate { get; set; } = string.Empty;
    public string ToDate { get; set; } = string.Empty;
    public int Days { get; set; } = 1;
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "pending"; // pending | approved | rejected
    public string? ReviewedBy { get; set; }
}
