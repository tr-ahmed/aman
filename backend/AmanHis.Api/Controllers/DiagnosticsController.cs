using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record UpdatePriceDto(decimal Price);
public record SubmitLabResultsDto(List<LabTestResultItem> Tests, bool Verify);
public record SubmitRadReportDto(string ReportFindings, string ReportImpression);
public record UpdateBloodReqStatusDto(string Status, string? BagNumber);

[ApiController]
[Route("api/v1/laboratory")]
[Authorize]
public class LaboratoryController(AmanHisDbContext db, BillingEngineService billing) : ControllerBase
{
    [HttpGet("catalog")]
    public async Task<IActionResult> ListCatalog() =>
        Ok(ApiResponse<List<LabServiceItem>>.Ok(await db.LabCatalog.ToListAsync()));

    [HttpPost("catalog")]
    public async Task<IActionResult> CreateCatalogItem([FromBody] LabServiceItem dto)
    {
        db.LabCatalog.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<LabServiceItem>.Ok(dto));
    }

    [HttpPatch("catalog/{code}/price")]
    public async Task<IActionResult> UpdatePrice(string code, [FromBody] UpdatePriceDto req)
    {
        var item = await db.LabCatalog.FindAsync(code);
        if (item is null) return NotFound();
        item.Price = req.Price;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<LabServiceItem>.Ok(item));
    }

    [HttpGet("orders")]
    public async Task<IActionResult> ListOrders() =>
        Ok(ApiResponse<List<LabOrder>>.Ok(await db.LabOrders.Include(o => o.Tests).OrderByDescending(o => o.CreatedAt).ToListAsync()));

    [HttpPost("orders")]
    public async Task<IActionResult> CreateOrder([FromBody] LabOrder dto)
    {
        var count = await db.LabOrders.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.OrderNumber = $"LAB-{DateTime.UtcNow.Year}-{501 + count}";
        dto.Barcode = $"BC{DateTime.UtcNow:yyMMdd}{501 + count}";
        foreach (var t in dto.Tests) t.Id = Guid.NewGuid().ToString("N");
        db.LabOrders.Add(dto);

        var total = dto.Tests.Sum(t => t.Price);
        if (total > 0)
        {
            await billing.CreateAutoInvoiceAsync(
                dto.PatientId, dto.DoctorId, null, "المعمل المركزي (LIS)",
                dto.Tests.Select(t => new InvoiceItem { ServiceName = t.TestName, Category = "معمل", Quantity = 1, UnitPrice = t.Price, Total = t.Price }).ToList(),
                "cash", markPaidImmediately: false, cashierName: User.Identity?.Name ?? "المعمل"
            );
        }

        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<LabOrder>.Ok(dto));
    }

    [HttpPatch("orders/{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateStatusDto req)
    {
        var ord = await db.LabOrders.FindAsync(id);
        if (ord is null) return NotFound();
        ord.Status = req.Status;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<LabOrder>.Ok(ord));
    }

    [HttpPut("orders/{id}/results")]
    public async Task<IActionResult> SubmitResults(string id, [FromBody] SubmitLabResultsDto req)
    {
        var ord = await db.LabOrders.Include(o => o.Tests).FirstOrDefaultAsync(o => o.Id == id);
        if (ord is null) return NotFound();
        foreach (var incoming in req.Tests)
        {
            var target = ord.Tests.FirstOrDefault(t => t.Id == incoming.Id || t.TestCode == incoming.TestCode);
            if (target is not null)
            {
                target.Value = incoming.Value;
                target.Flag = incoming.Flag;
            }
        }
        if (req.Verify)
        {
            ord.Status = "completed";
            ord.VerifiedBy = User.Identity?.Name ?? "طبيب المعمل";
            ord.VerifiedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<LabOrder>.Ok(ord));
    }
}

[ApiController]
[Route("api/v1/radiology")]
[Authorize]
public class RadiologyController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("catalog")]
    public async Task<IActionResult> ListCatalog() =>
        Ok(ApiResponse<List<RadiologyServiceItem>>.Ok(await db.RadiologyCatalog.ToListAsync()));

    [HttpPost("catalog")]
    public async Task<IActionResult> CreateCatalogItem([FromBody] RadiologyServiceItem dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.RadiologyCatalog.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<RadiologyServiceItem>.Ok(dto));
    }

    [HttpPatch("catalog/{id}/price")]
    public async Task<IActionResult> UpdatePrice(string id, [FromBody] UpdatePriceDto req)
    {
        var item = await db.RadiologyCatalog.FindAsync(id);
        if (item is null) return NotFound();
        item.Price = req.Price;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<RadiologyServiceItem>.Ok(item));
    }

    [HttpGet("orders")]
    public async Task<IActionResult> ListOrders() =>
        Ok(ApiResponse<List<RadiologyOrder>>.Ok(await db.RadiologyOrders.OrderByDescending(o => o.CreatedAt).ToListAsync()));

    [HttpPost("orders")]
    public async Task<IActionResult> CreateOrder([FromBody] RadiologyOrder dto)
    {
        var count = await db.RadiologyOrders.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.OrderNumber = $"RAD-{DateTime.UtcNow.Year}-{401 + count}";
        db.RadiologyOrders.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<RadiologyOrder>.Ok(dto));
    }

    [HttpPut("orders/{id}/report")]
    public async Task<IActionResult> SubmitReport(string id, [FromBody] SubmitRadReportDto req)
    {
        var ord = await db.RadiologyOrders.FindAsync(id);
        if (ord is null) return NotFound();
        ord.ReportFindings = req.ReportFindings;
        ord.ReportImpression = req.ReportImpression;
        ord.Status = "reported";
        ord.RadiologistName = User.Identity?.Name ?? "طبيب الأشعة";
        ord.ReportedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<RadiologyOrder>.Ok(ord));
    }
}

[ApiController]
[Route("api/v1/blood-bank")]
[Authorize]
public class BloodBankController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("units")]
    public async Task<IActionResult> ListUnits() =>
        Ok(ApiResponse<List<BloodUnit>>.Ok(await db.BloodUnits.ToListAsync()));

    [HttpPost("units")]
    public async Task<IActionResult> AddUnit([FromBody] BloodUnit dto)
    {
        var count = await db.BloodUnits.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.BagNumber = $"BB-{DateTime.UtcNow.Year}-{401 + count}";
        dto.Status = "available";
        db.BloodUnits.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<BloodUnit>.Ok(dto));
    }

    [HttpGet("requests")]
    public async Task<IActionResult> ListRequests() =>
        Ok(ApiResponse<List<BloodRequest>>.Ok(await db.BloodRequests.OrderByDescending(r => r.CreatedAt).ToListAsync()));

    [HttpPost("requests")]
    public async Task<IActionResult> CreateRequest([FromBody] BloodRequest dto)
    {
        var count = await db.BloodRequests.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.RequestNumber = $"BRQ-{DateTime.UtcNow.Year}-{101 + count}";
        dto.Status = "requested";
        db.BloodRequests.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<BloodRequest>.Ok(dto));
    }

    [HttpPatch("requests/{id}/status")]
    public async Task<IActionResult> UpdateRequestStatus(string id, [FromBody] UpdateBloodReqStatusDto req)
    {
        var br = await db.BloodRequests.FindAsync(id);
        if (br is null) return NotFound();
        br.Status = req.Status;
        if (!string.IsNullOrEmpty(req.BagNumber))
        {
            br.AssignedBagNumber = req.BagNumber;
            var bag = await db.BloodUnits.FirstOrDefaultAsync(b => b.BagNumber == req.BagNumber);
            if (bag is not null) bag.Status = req.Status == "issued" ? "issued" : "reserved";
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<BloodRequest>.Ok(br));
    }
}
