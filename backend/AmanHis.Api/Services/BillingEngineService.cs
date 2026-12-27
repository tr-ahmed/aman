using AmanHis.Api.Data;
using AmanHis.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace AmanHis.Api.Services;

/// <summary>
/// Server-side Auto-Billing + Balanced Double-Entry Journal Posting Engine.
/// Every clinical/hospital service automatically generates an Invoice and a balanced JournalEntry.
/// </summary>
public class BillingEngineService(AmanHisDbContext db)
{
    public async Task<Invoice> CreateAutoInvoiceAsync(
        string patientId,
        string? doctorId,
        string? appointmentId,
        string departmentName,
        List<InvoiceItem> items,
        string paymentMethod,
        bool markPaidImmediately,
        string cashierName,
        decimal discount = 0)
    {
        var patient = await db.Patients.FirstOrDefaultAsync(p => p.Id == patientId);
        var subtotal = items.Sum(i => i.Total);
        var afterDiscount = Math.Max(0, subtotal - discount);
        var coveragePct = patient?.InsuranceCoveragePercent ?? 0;
        var insuranceCovered = coveragePct > 0 ? Math.Round(afterDiscount * coveragePct / 100m, 2) : 0m;
        var patientDue = Math.Max(0, afterDiscount - insuranceCovered);
        var paidAmount = markPaidImmediately ? patientDue : 0m;

        var count = await db.Invoices.CountAsync();
        var invNo = $"INV-{DateTime.UtcNow.Year}-{9001 + count}";

        var invoice = new Invoice
        {
            InvoiceNumber = invNo,
            PatientId = patientId,
            DoctorId = doctorId,
            AppointmentId = appointmentId,
            DepartmentName = departmentName,
            Subtotal = subtotal,
            Discount = discount,
            InsuranceCovered = insuranceCovered,
            PatientDue = patientDue,
            PaidAmount = paidAmount,
            PaymentMethod = paymentMethod,
            Status = paidAmount >= patientDue && patientDue > 0 ? "paid" : paidAmount > 0 ? "partial" : patientDue == 0 ? "paid" : "unpaid",
            CashierName = cashierName,
            Items = items
        };

        db.Invoices.Add(invoice);

        // Update insurance company pending claims if insured
        if (insuranceCovered > 0 && !string.IsNullOrEmpty(patient?.InsuranceCompanyId))
        {
            var ins = await db.InsuranceCompanies.FirstOrDefaultAsync(c => c.Id == patient.InsuranceCompanyId);
            if (ins is not null) ins.PendingClaimsAmount += insuranceCovered;
        }

        // Auto-post balanced double-entry journal entry
        await PostInvoiceJournalEntryAsync(invoice, patient?.FullName ?? "مريض");

        return invoice;
    }

    private async Task PostInvoiceJournalEntryAsync(Invoice inv, string patientName)
    {
        if (inv.Subtotal <= 0) return;

        var jeCount = await db.JournalEntries.CountAsync();
        var lines = new List<JournalLine>();

        if (inv.PaidAmount > 0)
        {
            var isBank = inv.PaymentMethod is "card" or "transfer";
            lines.Add(new JournalLine
            {
                AccountCode = isBank ? "1020" : "1010",
                AccountName = isBank ? "حساب البنك / الفيزا" : "الخزينة الرئيسية (نقدي)",
                Debit = inv.PaidAmount,
                Credit = 0,
                Note = $"تحصيل فاتورة {inv.InvoiceNumber}"
            });
        }

        if (inv.InsuranceCovered > 0)
        {
            lines.Add(new JournalLine
            {
                AccountCode = "1110",
                AccountName = "مديونيات شركات التأمين والتعاقدات",
                Debit = inv.InsuranceCovered,
                Credit = 0,
                Note = $"حصة التأمين — {patientName}"
            });
        }

        var unpaidPatient = Math.Max(0, inv.PatientDue - inv.PaidAmount);
        if (unpaidPatient > 0)
        {
            lines.Add(new JournalLine
            {
                AccountCode = "1100",
                AccountName = "مديونيات المرضى (المدين)",
                Debit = unpaidPatient,
                Credit = 0,
                Note = $"متبقي على المريض: {patientName}"
            });
        }

        if (inv.Discount > 0)
        {
            lines.Add(new JournalLine
            {
                AccountCode = "5020",
                AccountName = "الخصومات والتخفيضات الممنوحة",
                Debit = inv.Discount,
                Credit = 0,
                Note = "خصم معتمد"
            });
        }

        lines.Add(new JournalLine
        {
            AccountCode = inv.DepartmentName.Contains("الرعاية") ? "4030" : inv.DepartmentName.Contains("عمليات") ? "4040" : "4010",
            AccountName = inv.DepartmentName.Contains("الرعاية") ? "إيرادات الرعاية المركزة (الدور التاسع)" : inv.DepartmentName.Contains("عمليات") ? "إيرادات العمليات والداخلي" : "إيرادات العيادات والخدمات الطبية",
            Debit = 0,
            Credit = inv.Subtotal,
            Note = $"{inv.DepartmentName} — {patientName}"
        });

        db.JournalEntries.Add(new JournalEntry
        {
            EntryNumber = $"JE-AUTO-{1001 + jeCount}",
            Date = DateTime.UtcNow.ToString("yyyy-MM-dd"),
            Description = $"قيد تلقائي: فاتورة {inv.InvoiceNumber} — {patientName}",
            Source = "auto_invoice",
            Department = inv.DepartmentName,
            CreatedBy = inv.CashierName,
            Lines = lines
        });
    }
}
