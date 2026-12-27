using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record TransferInpatientRequest(string BedId, string AttendingDoctorId, string Diagnosis);
public record UpdateBedRateRequest(decimal DailyRate);
public record TransferBedRequest(string NewBedId);
public record DischargeRequest(string DischargeSummary);
public record UpdateSurgeryStatusRequest(string Status, string? PostOpNotes);

[ApiController]
[Route("api/v1/emergency")]
[Authorize]
public class EmergencyController(AmanHisDbContext db, BillingEngineService billing, AuditService audit) : ControllerBase
{
    [HttpGet("cases")]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<EmergencyCase>>.Ok(await db.EmergencyCases.OrderByDescending(c => c.ArrivalTime).ToListAsync()));

    [HttpPost("cases")]
    public async Task<IActionResult> Create([FromBody] EmergencyCase dto)
    {
        var count = await db.EmergencyCases.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.ErNumber = $"ER-{DateTime.UtcNow.Year}-{101 + count}";
        dto.ArrivalTime = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        db.EmergencyCases.Add(dto);

        await billing.CreateAutoInvoiceAsync(
            dto.PatientId, dto.AssignedDoctorId, null, "قسم الطوارئ والاستقبال الحرج",
            [new InvoiceItem { ServiceName = "كشف ورعاية طوارئ (ER)", Category = "طوارئ", Quantity = 1, UnitPrice = 400, Total = 400 }],
            "cash", markPaidImmediately: false, cashierName: User.Identity?.Name ?? "الطوارئ"
        );

        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<EmergencyCase>.Ok(dto));
    }

    [HttpPatch("cases/{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusDto req)
    {
        var er = await db.EmergencyCases.FindAsync(id);
        if (er is null) return NotFound();

        // Financial Clearance Gate on ER Discharge
        if (req.Status == "discharged")
        {
            var unpaid = await db.Invoices
                .Where(i => i.PatientId == er.PatientId && i.Status != "paid" && i.PatientDue > i.PaidAmount)
                .SumAsync(i => i.PatientDue - i.PaidAmount);

            if (unpaid > 0)
                return BadRequest(ApiResponse<object>.Fail($"لا يمكن إخراج الحالة قبل تسوية المستحقات المالية بالخزينة ({unpaid:N2} ج.م)."));
        }

        er.Status = req.Status;
        audit.Log(User.Identity?.Name ?? "ER", "emergency", "الطوارئ", "تحديث حالة طوارئ", $"{er.ErNumber} → {req.Status}", "info", "clinical");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<EmergencyCase>.Ok(er));
    }

    [HttpPost("cases/{id}/transfer-inpatient")]
    public async Task<IActionResult> TransferToInpatient(string id, [FromBody] TransferInpatientRequest req)
    {
        var er = await db.EmergencyCases.FindAsync(id);
        var bed = await db.Beds.FindAsync(req.BedId);
        if (er is null || bed is null) return NotFound();
        if (bed.Status != "available") return BadRequest(ApiResponse<object>.Fail("السرير المختار غير متاح حالياً."));

        var admCount = await db.Admissions.CountAsync();
        var adm = new InpatientAdmission
        {
            AdmissionNumber = $"ADM-{DateTime.UtcNow.Year}-{301 + admCount}",
            PatientId = er.PatientId,
            BedId = bed.Id,
            AttendingDoctorId = req.AttendingDoctorId,
            DepartmentId = bed.WardType is "icu" or "nicu" ? "dept-icu" : "dept-ipd",
            Diagnosis = req.Diagnosis,
            Status = "admitted"
        };

        bed.Status = "occupied";
        bed.CurrentAdmissionId = adm.Id;
        er.Status = "admitted";
        db.Admissions.Add(adm);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<InpatientAdmission>.Ok(adm));
    }
}

[ApiController]
[Route("api/v1/inpatient")]
[Authorize]
public class InpatientController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("beds")]
    public async Task<IActionResult> ListBeds() =>
        Ok(ApiResponse<List<Bed>>.Ok(await db.Beds.ToListAsync()));

    [HttpPost("beds")]
    public async Task<IActionResult> CreateBed([FromBody] Bed dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        dto.Status = "available";
        db.Beds.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<Bed>.Ok(dto));
    }

    [HttpDelete("beds/{id}")]
    public async Task<IActionResult> DeleteBed(string id)
    {
        var bed = await db.Beds.FindAsync(id);
        if (bed is null) return NotFound();
        if (bed.Status == "occupied") return BadRequest(ApiResponse<object>.Fail("لا يمكن حذف سرير مشغول بمريض."));
        db.Beds.Remove(bed);
        await db.SaveChangesAsync();
        return Ok(ApiResponse<object>.Ok(new { deleted = true }));
    }

    [HttpPatch("beds/{bedId}/status")]
    public async Task<IActionResult> UpdateBedStatus(string bedId, [FromBody] UpdateStatusDto req)
    {
        var bed = await db.Beds.FindAsync(bedId);
        if (bed is null) return NotFound();
        bed.Status = req.Status;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Bed>.Ok(bed));
    }

    [HttpPatch("beds/{bedId}/rate")]
    public async Task<IActionResult> UpdateBedRate(string bedId, [FromBody] UpdateBedRateRequest req)
    {
        var bed = await db.Beds.FindAsync(bedId);
        if (bed is null) return NotFound();
        bed.DailyRate = req.DailyRate;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Bed>.Ok(bed));
    }

    [HttpGet("admissions")]
    public async Task<IActionResult> ListAdmissions() =>
        Ok(ApiResponse<List<InpatientAdmission>>.Ok(
            await db.Admissions.Include(a => a.MarOrders).Include(a => a.ProgressNotes).ToListAsync()));

    [HttpPost("admissions")]
    public async Task<IActionResult> Admit([FromBody] InpatientAdmission dto)
    {
        var bed = await db.Beds.FindAsync(dto.BedId);
        if (bed is null || bed.Status != "available")
            return BadRequest(ApiResponse<object>.Fail("السرير غير متاح للتنويم."));

        var count = await db.Admissions.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.AdmissionNumber = $"ADM-{DateTime.UtcNow.Year}-{301 + count}";
        dto.Status = "admitted";
        bed.Status = "occupied";
        bed.CurrentAdmissionId = dto.Id;
        db.Admissions.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<InpatientAdmission>.Ok(dto));
    }

    [HttpPost("admissions/{admissionId}/transfer-bed")]
    public async Task<IActionResult> TransferBed(string admissionId, [FromBody] TransferBedRequest req)
    {
        var adm = await db.Admissions.FindAsync(admissionId);
        var newBed = await db.Beds.FindAsync(req.NewBedId);
        if (adm is null || newBed is null || newBed.Status != "available")
            return BadRequest(ApiResponse<object>.Fail("السرير المستهدف غير متاح."));

        var oldBed = await db.Beds.FindAsync(adm.BedId);
        if (oldBed is not null)
        {
            oldBed.Status = "cleaning";
            oldBed.CurrentAdmissionId = null;
        }
        newBed.Status = "occupied";
        newBed.CurrentAdmissionId = adm.Id;
        adm.BedId = newBed.Id;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<InpatientAdmission>.Ok(adm));
    }

    [HttpPost("admissions/{id}/discharge")]
    public async Task<IActionResult> Discharge(string id, [FromBody] DischargeRequest req)
    {
        var adm = await db.Admissions.FindAsync(id);
        if (adm is null) return NotFound();
        adm.Status = "discharged";
        adm.DischargeDate = DateTime.UtcNow.ToString("yyyy-MM-dd");
        adm.DischargeSummary = req.DischargeSummary;
        var bed = await db.Beds.FindAsync(adm.BedId);
        if (bed is not null)
        {
            bed.Status = "cleaning";
            bed.CurrentAdmissionId = null;
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<InpatientAdmission>.Ok(adm));
    }

    [HttpPut("admissions/{admissionId}/icu-metrics")]
    public async Task<IActionResult> UpdateIcuMetrics(string admissionId, [FromBody] IcuMetrics metrics)
    {
        var adm = await db.Admissions.FindAsync(admissionId);
        if (adm is null) return NotFound();
        adm.IcuMetrics = metrics;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<InpatientAdmission>.Ok(adm));
    }
}

[ApiController]
[Route("api/v1/surgery")]
[Authorize]
public class SurgeryController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("cases")]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<SurgeryCase>>.Ok(await db.Surgeries.ToListAsync()));

    [HttpPost("cases")]
    public async Task<IActionResult> Schedule([FromBody] SurgeryCase dto)
    {
        var count = await db.Surgeries.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.SurgeryNumber = $"OR-{DateTime.UtcNow.Year}-{101 + count}";
        db.Surgeries.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<SurgeryCase>.Ok(dto));
    }

    [HttpPatch("cases/{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateSurgeryStatusRequest req)
    {
        var s = await db.Surgeries.FindAsync(id);
        if (s is null) return NotFound();
        s.Status = req.Status;
        if (!string.IsNullOrEmpty(req.PostOpNotes)) s.PostOpNotes = req.PostOpNotes;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<SurgeryCase>.Ok(s));
    }
}

[ApiController]
[Route("api/v1/physiotherapy")]
[Authorize]
public class PhysiotherapyController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("plans")]
    public async Task<IActionResult> List() =>
        Ok(ApiResponse<List<PhysioPlan>>.Ok(await db.PhysioPlans.Include(p => p.Sessions).ToListAsync()));

    [HttpPost("plans")]
    public async Task<IActionResult> CreatePlan([FromBody] PhysioPlan dto)
    {
        var count = await db.PhysioPlans.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.PlanNumber = $"PHY-{DateTime.UtcNow.Year}-{301 + count}";
        db.PhysioPlans.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<PhysioPlan>.Ok(dto));
    }

    [HttpPost("plans/{planId}/sessions")]
    public async Task<IActionResult> RecordSession(string planId, [FromBody] PhysioSessionLog log)
    {
        var plan = await db.PhysioPlans.Include(p => p.Sessions).FirstOrDefaultAsync(p => p.Id == planId);
        if (plan is null) return NotFound();
        log.Id = Guid.NewGuid().ToString("N");
        log.PlanId = plan.Id;
        log.SessionNumber = plan.CompletedSessions + 1;
        plan.Sessions.Add(log);
        plan.CompletedSessions += 1;
        if (plan.CompletedSessions >= plan.TotalSessions) plan.Status = "completed";
        await db.SaveChangesAsync();
        return Ok(ApiResponse<PhysioPlan>.Ok(plan));
    }
}
