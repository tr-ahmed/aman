using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class PrescriptionItem
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? EncounterId { get; set; }
    public string? DispenseOrderId { get; set; }
    public string? DrugId { get; set; }
    public string DrugName { get; set; } = string.Empty;
    public string GenericName { get; set; } = string.Empty;
    public string Dosage { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public string Duration { get; set; } = string.Empty;
    public string Route { get; set; } = "Oral";
    public string Instructions { get; set; } = string.Empty;
}

public class DentalToothRecord
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string EncounterId { get; set; } = string.Empty;
    public int ToothNumber { get; set; }
    public string Condition { get; set; } = "healthy";
    public string Notes { get; set; } = string.Empty;
}

public class MedicalEncounter
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? AppointmentId { get; set; }
    public string PatientId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string DepartmentId { get; set; } = string.Empty;
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string ChiefComplaint { get; set; } = string.Empty;
    public string HistoryOfPresentIllness { get; set; } = string.Empty;
    public string PhysicalExam { get; set; } = string.Empty;
    public string Icd10Code { get; set; } = string.Empty;
    public string DiagnosisEn { get; set; } = string.Empty;
    public string DiagnosisAr { get; set; } = string.Empty;
    public string TreatmentPlan { get; set; } = string.Empty;
    public string? FollowUpDate { get; set; }
    public string Disposition { get; set; } = "discharge";
    public List<PrescriptionItem> Prescriptions { get; set; } = [];
    public List<DentalToothRecord> DentalRecords { get; set; } = [];
}

public class LabServiceItem
{
    [Key]
    [MaxLength(32)]
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public string ReferenceRange { get; set; } = string.Empty;
    public decimal Price { get; set; }
}

public class LabTestResultItem
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string LabOrderId { get; set; } = string.Empty;
    public string TestCode { get; set; } = string.Empty;
    public string TestName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public string ReferenceRange { get; set; } = string.Empty;
    public string Flag { get; set; } = "pending"; // pending | normal | high | low | critical
    public decimal Price { get; set; }
}

public class LabOrder
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string OrderNumber { get; set; } = string.Empty;
    [MaxLength(32)]
    public string Barcode { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Source { get; set; } = "OPD";
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string Priority { get; set; } = "routine";
    public string Status { get; set; } = "ordered";
    public string? VerifiedBy { get; set; }
    public string? VerifiedAt { get; set; }
    public List<LabTestResultItem> Tests { get; set; } = [];
}

public class RadiologyServiceItem
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Modality { get; set; } = "X-Ray";
    public string BodyPart { get; set; } = string.Empty;
    public string StudyName { get; set; } = string.Empty;
    public decimal Price { get; set; }
}

public class RadiologyOrder
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string OrderNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string Source { get; set; } = "OPD";
    public string Modality { get; set; } = "X-Ray";
    public string BodyPart { get; set; } = string.Empty;
    public string StudyName { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string Priority { get; set; } = "routine";
    public string Status { get; set; } = "ordered";
    public decimal Price { get; set; }
    public string? ReportFindings { get; set; }
    public string? ReportImpression { get; set; }
    public string? RadiologistName { get; set; }
    public string? ReportedAt { get; set; }
}
