using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class EmergencyCase
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string ErNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string ArrivalTime { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public int TriageLevel { get; set; } = 3; // 1..5 ESI
    public string ChiefComplaint { get; set; } = string.Empty;
    public string VitalsSummary { get; set; } = string.Empty;
    public string BedNumber { get; set; } = "ER-01";
    public string AssignedDoctorId { get; set; } = string.Empty;
    public string Status { get; set; } = "waiting"; // waiting | in_treatment | observation | admitted | discharged
    public List<string> Interventions { get; set; } = [];
    public string? DispositionNotes { get; set; }
}

public class Bed
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string WardName { get; set; } = string.Empty;
    public string WardType { get; set; } = "general"; // general | private | vip | icu | nicu
    public string Floor { get; set; } = string.Empty;
    public string RoomNumber { get; set; } = string.Empty;
    [MaxLength(32)]
    public string BedNumber { get; set; } = string.Empty;
    public decimal DailyRate { get; set; }
    public string Status { get; set; } = "available"; // available | occupied | cleaning | maintenance
    public string? CurrentAdmissionId { get; set; }
}

public class MarOrder
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string AdmissionId { get; set; } = string.Empty;
    public string DrugName { get; set; } = string.Empty;
    public string Dose { get; set; } = string.Empty;
    public string ScheduleTime { get; set; } = string.Empty;
    public bool Administered { get; set; }
    public string? AdministeredBy { get; set; }
    public string? AdministeredAt { get; set; }
}

public class ProgressNote
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string AdmissionId { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string AuthorName { get; set; } = string.Empty;
    public string AuthorRole { get; set; } = "طبيب";
    public string Note { get; set; } = string.Empty;
}

public class IcuMetrics
{
    public string VentilatorMode { get; set; } = "Room Air";
    public int Fio2Percent { get; set; } = 21;
    public int Peep { get; set; }
    public int GcsScore { get; set; } = 15;
    public int IntakeMl { get; set; }
    public int OutputMl { get; set; }
    public int HeartRate { get; set; } = 80;
    public int MapPressure { get; set; } = 85;
    public int SpO2 { get; set; } = 98;
    public string AlertLevel { get; set; } = "stable"; // stable | watch | critical
}

public class InpatientAdmission
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string AdmissionNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string BedId { get; set; } = string.Empty;
    public string AttendingDoctorId { get; set; } = string.Empty;
    public string DepartmentId { get; set; } = string.Empty;
    public string AdmissionDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string Diagnosis { get; set; } = string.Empty;
    public string? DietaryOrder { get; set; }
    public string Status { get; set; } = "admitted"; // admitted | discharged
    public string? DischargeDate { get; set; }
    public string? DischargeSummary { get; set; }
    public List<MarOrder> MarOrders { get; set; } = [];
    public List<ProgressNote> ProgressNotes { get; set; } = [];
    public IcuMetrics? IcuMetrics { get; set; }
}

public class PreOpChecklist
{
    public bool ConsentSigned { get; set; }
    public bool FastingConfirmed { get; set; }
    public bool LabsReviewed { get; set; }
    public bool SiteMarked { get; set; }
    public bool AnesthesiaCleared { get; set; }
    public bool BloodTyped { get; set; }
}

public class SurgeryCase
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string SurgeryNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string ProcedureName { get; set; } = string.Empty;
    public string OrRoom { get; set; } = string.Empty;
    public string SurgeonId { get; set; } = string.Empty;
    public string AnesthesiologistName { get; set; } = string.Empty;
    public string ScheduledDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string ScheduledTime { get; set; } = string.Empty;
    public int DurationMinutes { get; set; } = 60;
    public string Priority { get; set; } = "elective"; // elective | urgent | emergency
    public string Status { get; set; } = "scheduled";
    public PreOpChecklist PreOpChecklist { get; set; } = new();
    public string? PostOpNotes { get; set; }
    public decimal EstimatedFee { get; set; }
}

public class PhysioSessionLog
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string PlanId { get; set; } = string.Empty;
    public int SessionNumber { get; set; }
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string TherapistName { get; set; } = string.Empty;
    public string Modalities { get; set; } = string.Empty;
    public int PainBefore { get; set; }
    public int PainAfter { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class PhysioPlan
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string PlanNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string ReferringDoctorId { get; set; } = string.Empty;
    public string TherapistName { get; set; } = string.Empty;
    public string Diagnosis { get; set; } = string.Empty;
    public int TotalSessions { get; set; }
    public int CompletedSessions { get; set; }
    public decimal SessionPrice { get; set; }
    public string Status { get; set; } = "active";
    public string NextSessionDate { get; set; } = string.Empty;
    public List<PhysioSessionLog> Sessions { get; set; } = [];
}
