using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Services;

/// <summary>
/// FEFO (First-Expired, First-Out) multi-batch inventory deduction service + Audit Logger.
/// </summary>
public class InventoryFefoService(AmanHisDbContext db)
{
    public async Task DeductDrugFefoAsync(string drugId, int qty)
    {
        var drug = await db.Drugs.Include(d => d.Batches).FirstOrDefaultAsync(d => d.Id == drugId);
        if (drug is null || qty <= 0) return;

        var remaining = qty;
        foreach (var batch in drug.Batches.Where(b => b.Quantity > 0).OrderBy(b => b.ExpiryDate))
        {
            if (remaining <= 0) break;
            var take = Math.Min(batch.Quantity, remaining);
            batch.Quantity -= take;
            remaining -= take;
        }
        drug.StockQty = Math.Max(0, drug.StockQty - qty);
    }

    public async Task DeductSupplyFefoAsync(string supplyId, int qty, string reference, string party, string performedBy)
    {
        var supply = await db.MedicalSupplies.Include(s => s.Batches).FirstOrDefaultAsync(s => s.Id == supplyId);
        if (supply is null || qty <= 0) return;

        var remaining = qty;
        foreach (var batch in supply.Batches.Where(b => b.Quantity > 0).OrderBy(b => b.ExpiryDate))
        {
            if (remaining <= 0) break;
            var take = Math.Min(batch.Quantity, remaining);
            batch.Quantity -= take;
            remaining -= take;
        }
        supply.StockQty = Math.Max(0, supply.StockQty - qty);

        db.StockMovements.Add(new StockMovement
        {
            SupplyId = supply.Id,
            SupplyName = supply.NameAr,
            Type = "out",
            Quantity = qty,
            Reference = reference,
            Party = party,
            PerformedBy = performedBy
        });
    }
}

public class AuditService(AmanHisDbContext db)
{
    public void Log(string userName, string userRole, string module, string action, string details, string severity = "info", string category = "operations", string? ip = null)
    {
        db.AuditLogs.Add(new AuditLogEntry
        {
            UserName = string.IsNullOrWhiteSpace(userName) ? "System" : userName,
            UserRole = string.IsNullOrWhiteSpace(userRole) ? "admin" : userRole,
            Module = module,
            Action = action,
            Details = details,
            Severity = severity,
            Category = category,
            IpAddress = ip
        });
    }
}
