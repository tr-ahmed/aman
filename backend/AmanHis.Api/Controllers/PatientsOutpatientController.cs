using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Hubs;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record UpdateStatusDto(string Status);

[ApiController]
[Route("api/v1/patients")]
[Authorize]
public class PatientsController(AmanHisDbContext db, AuditService audit) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 50, [FromQuery] string? search = null)
    {
        var all = await db.Patients.OrderByDescending(p => p.CreatedAt).ToListAsync();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var qNorm = ArabicTextNormalizer.Normalize(search);
            all = all.Where(p =>
                ArabicTextNormalizer.Normalize(p.FullName).Contains(qNorm) ||
                (p.FullNameEn?.ToLowerInvariant().Contains(qNorm) ?? false) ||
                p.NationalId.Contains(search.Trim()) ||
                p.Phone.Contains(search.Trim()) ||
                p.Mrn.Contains(search.Trim(), StringComparison.OrdinalIgnoreCase)
            ).ToList();
        }

        var total = all.Count;
        var items = all.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToList();
        return Ok(ApiResponse<PagedResult<Patient>>.Ok(new PagedResult<Patient>
        {
            Items = items,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = total
        }));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var patient = await db.Patients.FindAsync(id);
        return patient is null ? NotFound(ApiResponse<object>.Fail("ملف المريض غير موجود")) : Ok(ApiResponse<Patient>.Ok(patient));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Patient dto)
    {
        // Mandatory Hard-Lock: Prevent Duplicate National ID
        var cleanNid = dto.NationalId.Trim();
        if (!string.IsNullOrEmpty(cleanNid))
        {
            var existing = await db.Patients.FirstOrDefaultAsync(p => p.NationalId == cleanNid);
            if (existing is not null)
            {
                return Conflict(ApiResponse<Patient>.Fail(
                    $"ممنوع التكرار — الرقم القومي مسجل بالفعل للمريض: {existing.FullName} ({existing.Mrn})",
                    new Dictionary<string, string[]> { ["nationalId"] = [$"Existing MRN: {existing.Mrn}"] }
                ));
            }
        }

        var count = await db.Patients.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.Mrn = $"MRN-{DateTime.UtcNow.Year}-{1001 + count}";
        dto.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd");

        db.Patients.Add(dto);
        audit.Log(User.Identity?.Name ?? "Reception", "reception", "سجل المرضى", "فتح ملف مريض جديد", $"{dto.FullName} ({dto.Mrn})", "info", "clinical");
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<Patient>.Ok(dto));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] Patient dto)
    {
        var p = await db.Patients.FindAsync(id);
        if (p is null) return NotFound();
        p.FullName = dto.FullName;
        p.FullNameEn = dto.FullNameEn;
        p.Phone = dto.Phone;
        p.Address = dto.Address;
        p.BloodGroup = dto.BloodGroup;
        p.InsuranceCompanyId = dto.InsuranceCompanyId;
        p.InsurancePolicyNumber = dto.InsurancePolicyNumber;
        p.InsuranceCoveragePercent = dto.InsuranceCoveragePercent;
        p.Allergies = dto.Allergies;
        p.ChronicConditions = dto.ChronicConditions;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Patient>.Ok(p));
    }
}

[ApiController]
[Route("api/v1/appointments")]
[Authorize]
public class AppointmentsController(
    AmanHisDbContext db,
    BillingEngineService billing,
    IHubContext<HospitalHub> hub,
    AuditService audit) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? date = null)
    {
        var q = db.Appointments.AsQueryable();
        if (!string.IsNullOrWhiteSpace(date)) q = q.Where(a => a.Date == date);
        return Ok(ApiResponse<List<Appointment>>.Ok(await q.OrderByDescending(a => a.CreatedAt).ToListAsync()));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Appointment dto)
    {
        var dept = await db.Departments.FindAsync(dto.DepartmentId);
        var countToday = await db.Appointments.CountAsync(a => a.DepartmentId == dto.DepartmentId && a.Date == dto.Date);
        dto.Id = Guid.NewGuid().ToString("N");
        dto.QueueNumber = $"{dept?.Code ?? "Q"}-{countToday + 1:D2}";
        dto.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");

        db.Appointments.Add(dto);

        // Automatic Billing + Journal Entry on Booking
        if (dto.Fee > 0)
        {
            await billing.CreateAutoInvoiceAsync(
                dto.PatientId,
                dto.DoctorId,
                dto.Id,
                dept?.NameAr ?? "العيادات الخارجية",
                [new InvoiceItem { ServiceName = $"{dto.VisitType} — {dept?.NameAr}", Category = "عيادات", Quantity = 1, UnitPrice = dto.Fee, Total = dto.Fee }],
                dto.PaymentStatus == "insurance" ? "insurance" : "cash",
                markPaidImmediately: dto.PaymentStatus == "paid",
                cashierName: User.Identity?.Name ?? "الاستقبال"
            );
        }

        audit.Log(User.Identity?.Name ?? "Reception", "reception", "الاستقبال", "حجز كشف وإصدار دور", $"رقم الدور {dto.QueueNumber}", "info", "operations");
        await db.SaveChangesAsync();

        var patient = await db.Patients.FindAsync(dto.PatientId);
        await hub.Clients.All.SendAsync("QueueUpdated", new { dto.QueueNumber, patientName = patient?.FullName, clinic = dept?.NameAr });
        return StatusCode(201, ApiResponse<Appointment>.Ok(dto));
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusDto req)
    {
        var apt = await db.Appointments.FindAsync(id);
        if (apt is null) return NotFound();
        apt.Status = req.Status;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Appointment>.Ok(apt));
    }
}

[ApiController]
[Route("api/v1/triage")]
[Authorize]
public class TriageController(AmanHisDbContext db) : ControllerBase
{
    [HttpPost("vitals")]
    public async Task<IActionResult> RecordVitals([FromBody] VitalsRecord dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        dto.RecordedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        if (dto.HeightCm > 0)
            dto.Bmi = Math.Round(dto.WeightKg / Math.Pow(dto.HeightCm / 100.0, 2), 1);

        db.Vitals.Add(dto);
        if (!string.IsNullOrEmpty(dto.AppointmentId))
        {
            var apt = await db.Appointments.FindAsync(dto.AppointmentId);
            if (apt is not null && apt.Status is "booked" or "arrived") apt.Status = "triaged";
        }
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<VitalsRecord>.Ok(dto));
    }

    [HttpGet("patients/{patientId}/vitals")]
    public async Task<IActionResult> GetPatientVitals(string patientId) =>
        Ok(ApiResponse<List<VitalsRecord>>.Ok(
            await db.Vitals.Where(v => v.PatientId == patientId).OrderByDescending(v => v.RecordedAt).ToListAsync()));
}

[ApiController]
[Route("api/v1/emr")]
[Authorize]
public class EmrController(AmanHisDbContext db, AuditService audit) : ControllerBase
{
    [HttpGet("patients/{patientId}/encounters")]
    public async Task<IActionResult> ListByPatient(string patientId) =>
        Ok(ApiResponse<List<MedicalEncounter>>.Ok(
            await db.Encounters
                .Include(e => e.Prescriptions)
                .Include(e => e.DentalRecords)
                .Where(e => e.PatientId == patientId)
                .OrderByDescending(e => e.Date)
                .ToListAsync()));

    [HttpPost("encounters")]
    public async Task<IActionResult> CreateEncounter([FromBody] MedicalEncounter dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        dto.Date = DateTime.UtcNow.ToString("yyyy-MM-dd");
        foreach (var rx in dto.Prescriptions) rx.Id = Guid.NewGuid().ToString("N");
        foreach (var d in dto.DentalRecords) d.Id = Guid.NewGuid().ToString("N");

        db.Encounters.Add(dto);

        if (!string.IsNullOrEmpty(dto.AppointmentId))
        {
            var apt = await db.Appointments.FindAsync(dto.AppointmentId);
            if (apt is not null) apt.Status = "completed";
        }

        // Auto-route prescriptions to Pharmacy Dispense Queue
        if (dto.Prescriptions.Count > 0)
        {
            var rxCount = await db.DispenseOrders.CountAsync();
            var dispenseItems = dto.Prescriptions.Select(p => new PrescriptionItem
            {
                Id = Guid.NewGuid().ToString("N"),
                DrugId = p.DrugId,
                DrugName = p.DrugName,
                GenericName = p.GenericName,
                Dosage = p.Dosage,
                Frequency = p.Frequency,
                Duration = p.Duration,
                Route = p.Route,
                Instructions = p.Instructions
            }).ToList();

            db.DispenseOrders.Add(new DispenseOrder
            {
                RxNumber = $"RX-{DateTime.UtcNow.Year}-{801 + rxCount}",
                PatientId = dto.PatientId,
                DoctorId = dto.DoctorId,
                Status = "pending",
                Items = dispenseItems
            });
        }

        audit.Log(User.Identity?.Name ?? "Doctor", "doctor", "العيادات EMR", "اعتماد كشف وتشخيص ICD-10", $"{dto.Icd10Code} — {dto.DiagnosisAr}", "info", "clinical");
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<MedicalEncounter>.Ok(dto));
    }
}
