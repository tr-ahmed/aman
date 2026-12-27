using System.ComponentModel.DataAnnotations;

namespace AmanHis.Api.Entities;

public class InvoiceItem
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string InvoiceId { get; set; } = string.Empty;
    public string ServiceName { get; set; } = string.Empty;
    public string Category { get; set; } = "عيادات";
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal Total { get; set; }
}

public class Invoice
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string InvoiceNumber { get; set; } = string.Empty;
    public string PatientId { get; set; } = string.Empty;
    public string? DoctorId { get; set; }
    public string? AppointmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public decimal Subtotal { get; set; }
    public decimal Discount { get; set; }
    public decimal InsuranceCovered { get; set; }
    public decimal PatientDue { get; set; }
    public decimal PaidAmount { get; set; }
    public string PaymentMethod { get; set; } = "cash"; // cash | card | transfer | insurance | mixed
    public string Status { get; set; } = "unpaid"; // unpaid | partial | paid
    public string CashierName { get; set; } = string.Empty;
    public List<InvoiceItem> Items { get; set; } = [];
}

public class PettyCashExpense
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "نثريات تشغيل";
    public decimal Amount { get; set; }
    public string RecordedBy { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
}

public class CashierShiftClosure
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string ShiftCode { get; set; } = string.Empty;
    public string ClosedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm");
    public string CashierName { get; set; } = string.Empty;
    public decimal CashCollected { get; set; }
    public decimal CardCollected { get; set; }
    public decimal TransferCollected { get; set; }
    public decimal PettyCashTotal { get; set; }
    public decimal ExpectedCash { get; set; }
    public decimal ActualCountedCash { get; set; }
    public decimal Variance { get; set; }
    public string? Notes { get; set; }
}

public class JournalLine
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string JournalEntryId { get; set; } = string.Empty;
    [MaxLength(20)]
    public string AccountCode { get; set; } = string.Empty;
    public string AccountName { get; set; } = string.Empty;
    public decimal Debit { get; set; }
    public decimal Credit { get; set; }
    public string Note { get; set; } = string.Empty;
}

public class JournalEntry
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [MaxLength(32)]
    public string EntryNumber { get; set; } = string.Empty;
    public string Date { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd");
    public string Description { get; set; } = string.Empty;
    public string Source { get; set; } = "manual"; // manual | auto_invoice | auto_expense
    public string Department { get; set; } = "الحسابات العامة";
    public string CreatedBy { get; set; } = string.Empty;
    public List<JournalLine> Lines { get; set; } = [];
}
