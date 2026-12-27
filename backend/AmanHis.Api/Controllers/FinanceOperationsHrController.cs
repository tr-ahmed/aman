using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record PayInvoiceDto(decimal Amount, string Method);
public record RecordPunchDto(string StaffId, string Type, string Source, string? DeviceName);

[ApiController]
[Route("api/v1/billing")]
[Authorize]
public class BillingController(AmanHisDbContext db, AuditService audit) : ControllerBase
{
    [HttpGet("invoices")]
    public async Task<IActionResult> ListInvoices() =>
        Ok(ApiResponse<List<Invoice>>.Ok(await db.Invoices.Include(i => i.Items).OrderByDescending(i => i.CreatedAt).ToListAsync()));

    [HttpPost("invoices")]
    public async Task<IActionResult> CreateInvoice([FromBody] Invoice dto)
    {
        var count = await db.Invoices.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.InvoiceNumber = $"INV-{DateTime.UtcNow.Year}-{9001 + count}";
        foreach (var it in dto.Items) it.Id = Guid.NewGuid().ToString("N");
        db.Invoices.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<Invoice>.Ok(dto));
    }

    [HttpPost("invoices/{id}/pay")]
    public async Task<IActionResult> PayInvoice(string id, [FromBody] PayInvoiceDto req)
    {
        var inv = await db.Invoices.FindAsync(id);
        if (inv is null) return NotFound();
        inv.PaidAmount += req.Amount;
        inv.PaymentMethod = req.Method;
        inv.Status = inv.PaidAmount >= inv.PatientDue ? "paid" : "partial";
        audit.Log(User.Identity?.Name ?? "Cashier", "cashier", "الخزنة", "تحصيل دفعة فاتورة", $"{inv.InvoiceNumber} — {req.Amount:N2}", "info", "financial");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<Invoice>.Ok(inv));
    }

    [HttpGet("insurance")]
    public async Task<IActionResult> ListInsurance() =>
        Ok(ApiResponse<List<InsuranceCompany>>.Ok(await db.InsuranceCompanies.ToListAsync()));

    [HttpPost("insurance")]
    public async Task<IActionResult> CreateInsurance([FromBody] InsuranceCompany dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.InsuranceCompanies.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<InsuranceCompany>.Ok(dto));
    }

    [HttpPut("insurance/{id}")]
    public async Task<IActionResult> UpdateInsurance(string id, [FromBody] InsuranceCompany dto)
    {
        var ins = await db.InsuranceCompanies.FindAsync(id);
        if (ins is null) return NotFound();
        ins.Name = dto.Name;
        ins.DefaultCoveragePercent = dto.DefaultCoveragePercent;
        ins.Status = dto.Status;
        ins.ContractEndDate = dto.ContractEndDate;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<InsuranceCompany>.Ok(ins));
    }
}

[ApiController]
[Route("api/v1/accounting")]
[Authorize]
public class AccountingController(AmanHisDbContext db, AuditService audit) : ControllerBase
{
    [HttpGet("journal-entries")]
    public async Task<IActionResult> ListJournalEntries() =>
        Ok(ApiResponse<List<JournalEntry>>.Ok(
            await db.JournalEntries.Include(j => j.Lines).OrderByDescending(j => j.Date).ToListAsync()));

    [HttpPost("journal-entries")]
    public async Task<IActionResult> CreateJournalEntry([FromBody] JournalEntry dto)
    {
        var totalDr = dto.Lines.Sum(l => l.Debit);
        var totalCr = dto.Lines.Sum(l => l.Credit);
        if (totalDr <= 0 || totalDr != totalCr)
            return BadRequest(ApiResponse<object>.Fail($"القيد غير متزن: المدين ({totalDr:N2}) لا يساوي الدائن ({totalCr:N2})."));

        var count = await db.JournalEntries.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.EntryNumber = $"JE-{DateTime.UtcNow.Year}-{3001 + count}";
        dto.Source = "manual";
        dto.CreatedBy = User.Identity?.Name ?? "المحاسب";
        foreach (var l in dto.Lines) l.Id = Guid.NewGuid().ToString("N");

        db.JournalEntries.Add(dto);
        audit.Log(dto.CreatedBy, "cashier", "الحسابات والقيود", "ترحيل قيد يومي", $"{dto.EntryNumber} — {totalDr:N2}", "info", "financial");
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<JournalEntry>.Ok(dto));
    }

    [HttpGet("receivables")]
    public async Task<IActionResult> ListReceivables()
    {
        var patientDue = await db.Invoices
            .Where(i => i.Status != "paid" && i.PatientDue > i.PaidAmount)
            .Select(i => new { i.Id, i.InvoiceNumber, i.PatientId, i.DepartmentName, Remaining = i.PatientDue - i.PaidAmount, i.CreatedAt })
            .ToListAsync();
        var insuranceDue = await db.InsuranceCompanies.ToListAsync();
        return Ok(ApiResponse<object>.Ok(new { patientReceivables = patientDue, insuranceReceivables = insuranceDue }));
    }
}

[ApiController]
[Route("api/v1/maintenance")]
[Authorize]
public class MaintenanceController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("tickets")]
    public async Task<IActionResult> ListTickets() =>
        Ok(ApiResponse<List<MaintenanceTicket>>.Ok(await db.MaintenanceTickets.OrderByDescending(t => t.CreatedAt).ToListAsync()));

    [HttpPost("tickets")]
    public async Task<IActionResult> CreateTicket([FromBody] MaintenanceTicket dto)
    {
        var count = await db.MaintenanceTickets.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.TicketNo = $"MNT-{DateTime.UtcNow.Year}-{101 + count}";
        dto.ReportedBy = User.Identity?.Name ?? dto.ReportedBy;
        db.MaintenanceTickets.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<MaintenanceTicket>.Ok(dto));
    }

    [HttpPatch("tickets/{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusDto req)
    {
        var t = await db.MaintenanceTickets.FindAsync(id);
        if (t is null) return NotFound();
        t.Status = req.Status;
        if (req.Status == "resolved") t.ResolvedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<MaintenanceTicket>.Ok(t));
    }
}

[ApiController]
[Route("api/v1/admin-forms")]
[Authorize]
public class AdminFormsController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("vouchers")]
    public async Task<IActionResult> ListVouchers() =>
        Ok(ApiResponse<List<AdminVoucher>>.Ok(await db.AdminVouchers.OrderByDescending(v => v.Date).ToListAsync()));

    [HttpPost("vouchers")]
    public async Task<IActionResult> CreateVoucher([FromBody] AdminVoucher dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        dto.CreatedBy = User.Identity?.Name ?? dto.CreatedBy;
        db.AdminVouchers.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<AdminVoucher>.Ok(dto));
    }
}

[ApiController]
[Route("api/v1/hr")]
[Authorize]
public class HrController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("staff")]
    public async Task<IActionResult> ListStaff() =>
        Ok(ApiResponse<List<StaffMember>>.Ok(await db.Staff.ToListAsync()));

    [HttpPost("staff")]
    public async Task<IActionResult> CreateStaff([FromBody] StaffMember dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.Staff.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<StaffMember>.Ok(dto));
    }

    [HttpPut("staff/{id}")]
    public async Task<IActionResult> UpdateStaff(string id, [FromBody] StaffMember dto)
    {
        var st = await db.Staff.FindAsync(id);
        if (st is null) return NotFound();
        st.Name = dto.Name;
        st.JobTitle = dto.JobTitle;
        st.Phone = dto.Phone;
        st.Shift = dto.Shift;
        st.ConsultationFee = dto.ConsultationFee;
        st.MonthlySalary = dto.MonthlySalary;
        st.AttendanceStatus = dto.AttendanceStatus;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<StaffMember>.Ok(st));
    }

    [HttpGet("attendance")]
    public async Task<IActionResult> ListAttendance([FromQuery] string? date = null)
    {
        var q = db.AttendanceLogs.AsQueryable();
        if (!string.IsNullOrWhiteSpace(date)) q = q.Where(a => a.Date == date);
        return Ok(ApiResponse<List<AttendanceLog>>.Ok(await q.OrderByDescending(a => a.Date).ToListAsync()));
    }

    [HttpPost("attendance/punch")]
    public async Task<IActionResult> RecordPunch([FromBody] RecordPunchDto req)
    {
        var st = await db.Staff.FindAsync(req.StaffId);
        if (st is null) return NotFound();
        var today = DateTime.UtcNow.ToString("yyyy-MM-dd");
        var timeNow = DateTime.UtcNow.ToString("HH:mm");
        var log = await db.AttendanceLogs.FirstOrDefaultAsync(a => a.StaffId == st.Id && a.Date == today);
        if (log is null)
        {
            log = new AttendanceLog
            {
                StaffId = st.Id,
                StaffName = st.Name,
                EmployeeCode = st.EmployeeCode,
                Date = today,
                Shift = st.Shift,
                CheckIn = req.Type == "in" ? timeNow : null,
                CheckOut = req.Type == "out" ? timeNow : null,
                Source = req.Source,
                DeviceName = req.DeviceName,
                Status = "present"
            };
            db.AttendanceLogs.Add(log);
        }
        else if (req.Type == "out")
        {
            log.CheckOut = timeNow;
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<AttendanceLog>.Ok(log));
    }

    [HttpGet("biometric-devices")]
    public async Task<IActionResult> ListDevices() =>
        Ok(ApiResponse<List<BiometricDevice>>.Ok(await db.BiometricDevices.ToListAsync()));

    [HttpPost("biometric-devices/{deviceId}/sync")]
    public async Task<IActionResult> SyncDevice(string deviceId)
    {
        var dev = await db.BiometricDevices.FindAsync(deviceId);
        if (dev is null) return NotFound();
        dev.LastSyncAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<object>.Ok(new { syncedCount = 0, logs = Array.Empty<AttendanceLog>() }, $"تمت مزامنة جهاز {dev.Name} بنجاح."));
    }
}

[ApiController]
[Route("api/v1/reports")]
[Authorize]
public class ReportsController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("ledgers/{type}")]
    public async Task<IActionResult> Ledger(string type, [FromQuery] string? fromDate = null, [FromQuery] string? toDate = null)
    {
        object data = type.ToLowerInvariant() switch
        {
            "invoices" => await db.Invoices.Include(i => i.Items).ToListAsync(),
            "appointments" => await db.Appointments.ToListAsync(),
            "admissions" => await db.Admissions.ToListAsync(),
            "surgeries" => await db.Surgeries.ToListAsync(),
            "diagnostics" => await db.LabOrders.Include(l => l.Tests).ToListAsync(),
            "pharmacy" => await db.DispenseOrders.Include(d => d.Items).ToListAsync(),
            "patients" => await db.Patients.ToListAsync(),
            _ => Array.Empty<object>()
        };
        return Ok(ApiResponse<object>.Ok(data));
    }
}

[ApiController]
[Route("api/v1/settings")]
[Authorize]
public class SettingsController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("hospital")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSettings() =>
        Ok(ApiResponse<HospitalSettings>.Ok(await db.HospitalSettings.FirstOrDefaultAsync() ?? new HospitalSettings()));

    [HttpPut("hospital")]
    public async Task<IActionResult> UpdateSettings([FromBody] HospitalSettings dto)
    {
        var cur = await db.HospitalSettings.FirstOrDefaultAsync();
        if (cur is null)
        {
            dto.Id = 0;
            db.HospitalSettings.Add(dto);
            cur = dto;
        }
        else
        {
            cur.NameAr = dto.NameAr;
            cur.NameEn = dto.NameEn;
            cur.TaglineAr = dto.TaglineAr;
            cur.Phone = dto.Phone;
            cur.Hotline = dto.Hotline;
            cur.Address = dto.Address;
            cur.Email = dto.Email;
            cur.LicenseNumber = dto.LicenseNumber;
            cur.TaxNumber = dto.TaxNumber;
            cur.Currency = dto.Currency;
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<HospitalSettings>.Ok(cur));
    }

    [HttpGet("audit-logs")]
    public async Task<IActionResult> ListAuditLogs([FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 50)
    {
        var total = await db.AuditLogs.CountAsync();
        var items = await db.AuditLogs
            .OrderByDescending(a => a.Timestamp)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        return Ok(ApiResponse<PagedResult<AuditLogEntry>>.Ok(new PagedResult<AuditLogEntry>
        {
            Items = items,
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = total
        }));
    }
}
