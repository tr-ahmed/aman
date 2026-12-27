using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class InsuranceCompany
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int DefaultCoveragePercent { get; set; }
    public string ContractEndDate { get; set; } = string.Empty;
    public int ActivePatientsCount { get; set; }
    public decimal PendingClaimsAmount { get; set; }
    public string Status { get; set; } = "active"; // active | suspended
}

public class Patient
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string Mrn { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? FullNameEn { get; set; }
    [MaxLength(20)]
    public string NationalId { get; set; } = string.Empty;
    [MaxLength(20)]
    public string Phone { get; set; } = string.Empty;
    public string Gender { get; set; } = "male"; // male | female
    public int Age { get; set; }
    public string DateOfBirth { get; set; } = string.Empty;
    public string BloodGroup { get; set; } = "غير محدد";
    public string Address { get; set; } = "محافظة بني سويف";
    public string? InsuranceCompanyId { get; set; }
    public string? InsurancePolicyNumber { get; set; }
    public int InsuranceCoveragePercent { get; set; }
    public List<string> Allergies { get; set; } = [];
    public List<string> ChronicConditions { get; set; } = [];
    public string EmergencyContactName { get; set; } = string.Empty;
    public string EmergencyContactPhone { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
}

public class PatientAttachment
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string PatientId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "تقرير طبي";
    public string FileName { get; set; } = string.Empty;
    public int FileSizeKb { get; set; }
    public string? DataUrl { get; set; }
    public string UploadedBy { get; set; } = string.Empty;
    public string UploadedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class Appointment
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string QueueNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string DepartmentId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string TimeSlot { get; set; } = string.Empty;
    public string VisitType { get; set; } = "كشف جديد";
    public string Status { get; set; } = "booked"; // booked | arrived | triaged | in_consultation | completed | cancelled
    public string PaymentStatus { get; set; } = "paid"; // paid | unpaid | insurance
    public decimal Fee { get; set; }
    public string? Notes { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class VitalsRecord
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? AppointmentId { get; set; }
    public string PatientId { get; set; } = string.Empty;
    public string RecordedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string RecordedBy { get; set; } = string.Empty;
    public int BpSystolic { get; set; }
    public int BpDiastolic { get; set; }
    public int HeartRate { get; set; }
    public double Temperature { get; set; }
    public int SpO2 { get; set; }
    public int RespiratoryRate { get; set; }
    public double WeightKg { get; set; }
    public double HeightCm { get; set; }
    public double Bmi { get; set; }
    public double? BloodSugar { get; set; }
    public int PainScore { get; set; }
    public string? Notes { get; set; }
}
