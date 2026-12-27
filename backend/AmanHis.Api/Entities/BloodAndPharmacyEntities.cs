using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class BloodUnit
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string BagNumber { get; set; } = string.Empty;
    public string BloodGroup { get; set; } = "O+";
    public string Component { get; set; } = "PRBCs (كريات حمراء)";
    public int VolumeMl { get; set; } = 450;
    public string DonorName { get; set; } = string.Empty;
    public string DonorPhone { get; set; } = string.Empty;
    public string CollectedDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string ExpiryDate { get; set; } = DateTime.UtcNow.AddDays(42).ToString("yyyy-MM-dd");
    public string ScreeningStatus { get; set; } = "cleared";
    public string Status { get; set; } = "available";
}

public class BloodRequest
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string RequestNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string BloodGroup { get; set; } = "O+";
    public string Component { get; set; } = "PRBCs (كريات حمراء)";
    public int UnitsRequested { get; set; } = 1;
    public string Priority { get; set; } = "routine";
    public string Status { get; set; } = "requested";
    public string? AssignedBagNumber { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string? Notes { get; set; }
}

public class StockBatch
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? DrugId { get; set; }
    public string? SupplyId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public string ExpiryDate { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string ReceivedDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string? Supplier { get; set; }
}

public class PharmacyDrug
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string Code { get; set; } = string.Empty;
    public string BrandName { get; set; } = string.Empty;
    public string GenericName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Form { get; set; } = string.Empty;
    public string Strength { get; set; } = string.Empty;
    public int StockQty { get; set; }
    public int ReorderLevel { get; set; }
    public decimal UnitPrice { get; set; }
    public string ExpiryDate { get; set; } = string.Empty;
    public string BatchNumber { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public List<StockBatch> Batches { get; set; } = [];
}

public class DispenseOrder
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string RxNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string DoctorId { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string Status { get; set; } = "pending"; // pending | dispensed
    public decimal TotalAmount { get; set; }
    public string? DispensedBy { get; set; }
    public string? DispensedAt { get; set; }
    public List<PrescriptionItem> Items { get; set; } = [];
}

public class PharmacyReturn
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string ReturnNumber { get; set; } = string.Empty;
    public string? RxNumber { get; set; }
    public string DrugId { get; set; } = string.Empty;
    public string DrugName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal RefundAmount { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string ProcessedBy { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class MedicalSupplyItem
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string Sku { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string Category { get; set; } = "مستهلكات تمريض";
    public string Unit { get; set; } = "عبوة";
    public int StockQty { get; set; }
    public int ReorderLevel { get; set; }
    public decimal UnitCost { get; set; }
    public string Supplier { get; set; } = string.Empty;
    public string WarehouseLocation { get; set; } = "المخزن الرئيسي";
    public List<StockBatch> Batches { get; set; } = [];
}

public class DepartmentRequisition
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string ReqNumber { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string RequestedBy { get; set; } = string.Empty;
    public string SupplyId { get; set; } = string.Empty;
    public string SupplyName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string Status { get; set; } = "pending";
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class PurchaseOrder
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string PoNumber { get; set; } = string.Empty;
    public string Supplier { get; set; } = string.Empty;
    public string SupplyId { get; set; } = string.Empty;
    public string SupplyName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal TotalCost { get; set; }
    public string Status { get; set; } = "ordered";
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string ExpectedDate { get; set; } = string.Empty;
}

public class StockMovement
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string SupplyId { get; set; } = string.Empty;
    public string SupplyName { get; set; } = string.Empty;
    public string Type { get; set; } = "in"; // in | out | adjustment | waste
    public int Quantity { get; set; }
    public string Reference { get; set; } = string.Empty;
    public string Party { get; set; } = string.Empty;
    public string PerformedBy { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string? Notes { get; set; }
}
