using AmanHis.Api.Common;
using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using AmanHis.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Controllers;

public record RestockDrugDto(int AddQty);
public record CreateRequisitionDto(string DepartmentName, string SupplyId, int Quantity);
public record CreatePoDto(string Supplier, string SupplyId, int Quantity, string ExpectedDate);
public record UpdateEquipStatusDto(string Status, string? Notes);
public record LogPmDto(string NextPmDate, string Notes);
public record UpdateCssdStatusDto(string Status, string? BiologicalIndicator);

[ApiController]
[Route("api/v1/pharmacy")]
[Authorize]
public class PharmacyController(AmanHisDbContext db, InventoryFefoService fefo, BillingEngineService billing) : ControllerBase
{
    [HttpGet("drugs")]
    public async Task<IActionResult> ListDrugs() =>
        Ok(ApiResponse<List<PharmacyDrug>>.Ok(await db.Drugs.Include(d => d.Batches).ToListAsync()));

    [HttpPost("drugs")]
    public async Task<IActionResult> CreateDrug([FromBody] PharmacyDrug dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.Drugs.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<PharmacyDrug>.Ok(dto));
    }

    [HttpPut("drugs/{id}")]
    public async Task<IActionResult> UpdateDrug(string id, [FromBody] PharmacyDrug dto)
    {
        var d = await db.Drugs.FindAsync(id);
        if (d is null) return NotFound();
        d.BrandName = dto.BrandName;
        d.GenericName = dto.GenericName;
        d.UnitPrice = dto.UnitPrice;
        d.ReorderLevel = dto.ReorderLevel;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<PharmacyDrug>.Ok(d));
    }

    [HttpPost("drugs/{id}/restock")]
    public async Task<IActionResult> RestockDrug(string id, [FromBody] RestockDrugDto req)
    {
        var d = await db.Drugs.Include(x => x.Batches).FirstOrDefaultAsync(x => x.Id == id);
        if (d is null) return NotFound();
        d.StockQty += req.AddQty;
        d.Batches.Add(new StockBatch
        {
            DrugId = d.Id,
            BatchNumber = $"LOT-{DateTime.UtcNow:yyMMdd}-{Random.Shared.Next(10, 99)}",
            ExpiryDate = DateTime.UtcNow.AddMonths(18).ToString("yyyy-MM-dd"),
            Quantity = req.AddQty,
            Supplier = d.Supplier
        });
        await db.SaveChangesAsync();
        return Ok(ApiResponse<PharmacyDrug>.Ok(d));
    }

    [HttpGet("dispense-orders")]
    public async Task<IActionResult> ListDispenseOrders() =>
        Ok(ApiResponse<List<DispenseOrder>>.Ok(
            await db.DispenseOrders.Include(o => o.Items).OrderByDescending(o => o.CreatedAt).ToListAsync()));

    [HttpPost("dispense-orders/{id}/dispense")]
    public async Task<IActionResult> Dispense(string id)
    {
        var order = await db.DispenseOrders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id);
        if (order is null) return NotFound();
        if (order.Status == "dispensed") return BadRequest(ApiResponse<object>.Fail("تم صرف هذه الروشتة مسبقاً."));

        decimal total = 0;
        var invItems = new List<InvoiceItem>();
        foreach (var item in order.Items)
        {
            if (!string.IsNullOrEmpty(item.DrugId))
            {
                var drug = await db.Drugs.FindAsync(item.DrugId);
                if (drug is not null)
                {
                    await fefo.DeductDrugFefoAsync(drug.Id, 1);
                    total += drug.UnitPrice;
                    invItems.Add(new InvoiceItem { ServiceName = drug.BrandName, Category = "صيدلية", Quantity = 1, UnitPrice = drug.UnitPrice, Total = drug.UnitPrice });
                }
            }
        }

        order.Status = "dispensed";
        order.TotalAmount = total;
        order.DispensedBy = User.Identity?.Name ?? "الصيدلي";
        order.DispensedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");

        if (invItems.Count > 0)
        {
            await billing.CreateAutoInvoiceAsync(order.PatientId, order.DoctorId, null, "الصيدلية الإكلينيكية", invItems, "cash", false, order.DispensedBy);
        }

        await db.SaveChangesAsync();
        return Ok(ApiResponse<DispenseOrder>.Ok(order));
    }
}

[ApiController]
[Route("api/v1/inventory")]
[Authorize]
public class InventoryController(AmanHisDbContext db, InventoryFefoService fefo) : ControllerBase
{
    [HttpGet("supplies")]
    public async Task<IActionResult> ListSupplies() =>
        Ok(ApiResponse<List<MedicalSupplyItem>>.Ok(await db.MedicalSupplies.Include(s => s.Batches).ToListAsync()));

    [HttpPost("supplies")]
    public async Task<IActionResult> CreateSupply([FromBody] MedicalSupplyItem dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.MedicalSupplies.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<MedicalSupplyItem>.Ok(dto));
    }

    [HttpGet("requisitions")]
    public async Task<IActionResult> ListRequisitions() =>
        Ok(ApiResponse<List<DepartmentRequisition>>.Ok(await db.Requisitions.OrderByDescending(r => r.CreatedAt).ToListAsync()));

    [HttpPost("requisitions")]
    public async Task<IActionResult> CreateRequisition([FromBody] CreateRequisitionDto req)
    {
        var sup = await db.MedicalSupplies.FindAsync(req.SupplyId);
        if (sup is null) return NotFound();
        var count = await db.Requisitions.CountAsync();
        var item = new DepartmentRequisition
        {
            ReqNumber = $"REQ-{DateTime.UtcNow.Year}-{201 + count}",
            DepartmentName = req.DepartmentName,
            RequestedBy = User.Identity?.Name ?? "تمريض",
            SupplyId = sup.Id,
            SupplyName = sup.NameAr,
            Quantity = req.Quantity,
            Status = "pending"
        };
        db.Requisitions.Add(item);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<DepartmentRequisition>.Ok(item));
    }

    [HttpPost("requisitions/{id}/fulfill")]
    public async Task<IActionResult> FulfillRequisition(string id)
    {
        var req = await db.Requisitions.FindAsync(id);
        if (req is null) return NotFound();
        req.Status = "fulfilled";
        await fefo.DeductSupplyFefoAsync(req.SupplyId, req.Quantity, req.ReqNumber, req.DepartmentName, User.Identity?.Name ?? "أمين المخزن");
        await db.SaveChangesAsync();
        return Ok(ApiResponse<DepartmentRequisition>.Ok(req));
    }

    [HttpGet("purchase-orders")]
    public async Task<IActionResult> ListPurchaseOrders() =>
        Ok(ApiResponse<List<PurchaseOrder>>.Ok(await db.PurchaseOrders.OrderByDescending(p => p.CreatedAt).ToListAsync()));

    [HttpPost("purchase-orders")]
    public async Task<IActionResult> CreatePo([FromBody] CreatePoDto dto)
    {
        var sup = await db.MedicalSupplies.FindAsync(dto.SupplyId);
        if (sup is null) return NotFound();
        var count = await db.PurchaseOrders.CountAsync();
        var po = new PurchaseOrder
        {
            PoNumber = $"PO-{DateTime.UtcNow.Year}-{701 + count}",
            Supplier = dto.Supplier,
            SupplyId = sup.Id,
            SupplyName = sup.NameAr,
            Quantity = dto.Quantity,
            TotalCost = dto.Quantity * sup.UnitCost,
            Status = "ordered",
            ExpectedDate = dto.ExpectedDate
        };
        db.PurchaseOrders.Add(po);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<PurchaseOrder>.Ok(po));
    }

    [HttpPost("purchase-orders/{id}/receive")]
    public async Task<IActionResult> ReceivePo(string id)
    {
        var po = await db.PurchaseOrders.FindAsync(id);
        if (po is null) return NotFound();
        po.Status = "received";
        var sup = await db.MedicalSupplies.Include(s => s.Batches).FirstOrDefaultAsync(s => s.Id == po.SupplyId);
        if (sup is not null)
        {
            sup.StockQty += po.Quantity;
            sup.Batches.Add(new StockBatch
            {
                SupplyId = sup.Id,
                BatchNumber = $"PO-{po.PoNumber}",
                ExpiryDate = DateTime.UtcNow.AddMonths(24).ToString("yyyy-MM-dd"),
                Quantity = po.Quantity,
                Supplier = po.Supplier
            });
            db.StockMovements.Add(new StockMovement
            {
                SupplyId = sup.Id,
                SupplyName = sup.NameAr,
                Type = "in",
                Quantity = po.Quantity,
                Reference = po.PoNumber,
                Party = po.Supplier,
                PerformedBy = User.Identity?.Name ?? "أمين المخزن"
            });
        }
        await db.SaveChangesAsync();
        return Ok(ApiResponse<PurchaseOrder>.Ok(po));
    }
}

[ApiController]
[Route("api/v1/assets")]
[Authorize]
public class AssetsController(AmanHisDbContext db) : ControllerBase
{
    [HttpGet("equipment")]
    public async Task<IActionResult> ListEquipment() =>
        Ok(ApiResponse<List<MedicalEquipment>>.Ok(await db.Equipment.ToListAsync()));

    [HttpPost("equipment")]
    public async Task<IActionResult> CreateEquipment([FromBody] MedicalEquipment dto)
    {
        dto.Id = Guid.NewGuid().ToString("N");
        db.Equipment.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<MedicalEquipment>.Ok(dto));
    }

    [HttpPatch("equipment/{id}/status")]
    public async Task<IActionResult> UpdateEquipmentStatus(string id, [FromBody] UpdateEquipStatusDto req)
    {
        var eq = await db.Equipment.FindAsync(id);
        if (eq is null) return NotFound();
        eq.Status = req.Status;
        if (req.Notes is not null) eq.Notes = req.Notes;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<MedicalEquipment>.Ok(eq));
    }

    [HttpPost("equipment/{id}/maintenance")]
    public async Task<IActionResult> LogMaintenance(string id, [FromBody] LogPmDto req)
    {
        var eq = await db.Equipment.FindAsync(id);
        if (eq is null) return NotFound();
        eq.LastPmDate = DateTime.UtcNow.ToString("yyyy-MM-dd");
        eq.NextPmDate = req.NextPmDate;
        eq.Status = "operational";
        eq.Notes = req.Notes;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<MedicalEquipment>.Ok(eq));
    }

    [HttpGet("cssd-cycles")]
    public async Task<IActionResult> ListCssd() =>
        Ok(ApiResponse<List<CssdCycle>>.Ok(await db.CssdCycles.OrderByDescending(c => c.Timestamp).ToListAsync()));

    [HttpPost("cssd-cycles")]
    public async Task<IActionResult> CreateCssd([FromBody] CssdCycle dto)
    {
        var count = await db.CssdCycles.CountAsync();
        dto.Id = Guid.NewGuid().ToString("N");
        dto.CycleNumber = $"CYC-{DateTime.UtcNow.Year}-{901 + count}";
        db.CssdCycles.Add(dto);
        await db.SaveChangesAsync();
        return StatusCode(201, ApiResponse<CssdCycle>.Ok(dto));
    }

    [HttpPatch("cssd-cycles/{id}/status")]
    public async Task<IActionResult> UpdateCssdStatus(string id, [FromBody] UpdateCssdStatusDto req)
    {
        var c = await db.CssdCycles.FindAsync(id);
        if (c is null) return NotFound();
        c.Status = req.Status;
        if (!string.IsNullOrEmpty(req.BiologicalIndicator)) c.BiologicalIndicator = req.BiologicalIndicator;
        await db.SaveChangesAsync();
        return Ok(ApiResponse<CssdCycle>.Ok(c));
    }
}
