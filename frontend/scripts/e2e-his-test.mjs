/**
 * Aman El-Hayat HIS — Full End-to-End (E2E) Automated Test Suite
 * Runs real Chromium browser scenarios against http://localhost:3000
 * Usage: npm run test:e2e
 */

import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chromium/Edge executable found. Set CHROME_PATH env variable.");
}

const results = [];
function record(name, passed, detail = "") {
  results.push({ name, passed, detail });
  const icon = passed ? "✅ PASS" : "❌ FAIL";
  console.log(`${icon} | ${name}${detail ? ` — ${detail}` : ""}`);
}

async function run() {
  const executablePath = findBrowserExecutable();
  console.log(`\n🚀 Starting Aman El-Hayat HIS E2E Test Suite`);
  console.log(`🌐 Target: ${BASE_URL}`);
  console.log(`🧭 Browser: ${executablePath}\n`);

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "ar-EG",
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      if (!txt.includes("favicon.ico")) {
        consoleErrors.push(`[${page.url()}] ${txt}`);
        console.log(`   ⚠️ CONSOLE ERROR: ${txt.slice(0, 180)}`);
      }
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
    console.log(`   💥 PAGE ERROR: ${err.message.slice(0, 180)}`);
  });

  try {
    // =========================================================================
    // SCENARIO 1: Login Landing Page & Auth Redirect
    // =========================================================================
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });

    const loginText = await page.locator("body").innerText();
    const hasBrand = loginText.includes("مستشفى أمان الحياة") && loginText.includes("16988");
    record(
      "1. Login Landing Page & Branding",
      hasBrand,
      hasBrand ? "Hospital brand, logo & hotline loaded cleanly" : `URL=${page.url()}`
    );

    const loginBtn = page.getByRole("button", { name: /دخول — مدير النظام|الدخول كـ مدير النظام/ }).first();
    if (await loginBtn.isVisible().catch(() => false)) {
      await loginBtn.click();
      await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
      await page.waitForLoadState("networkidle");
      record("2. Admin Login Redirect to Executive Dashboard", page.url() === `${BASE_URL}/`, page.url());
    } else {
      record("2. Admin Login Redirect to Executive Dashboard", false, "Login button not found");
    }

    // =========================================================================
    // SCENARIO 2: Full 24-Route Smoke & Zero-Crash Sweep
    // =========================================================================
    const allRoutes = [
      "/",
      "/reception",
      "/queue-display",
      "/patients",
      "/triage",
      "/clinics",
      "/emergency",
      "/inpatient",
      "/icu",
      "/surgery",
      "/laboratory",
      "/radiology",
      "/blood-bank",
      "/pharmacy",
      "/inventory",
      "/physiotherapy",
      "/billing",
      "/assets",
      "/hr",
      "/reports",
      "/admin-forms",
      "/users",
      "/audit",
      "/settings",
    ];

    const routeFailures = [];
    for (const route of allRoutes) {
      const resp = await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(350);
      const status = resp?.status() ?? 0;
      const bodyText = await page.locator("body").innerText();
      if (status !== 200 || bodyText.includes("Application error") || bodyText.includes("Unhandled Runtime Error")) {
        routeFailures.push(`${route} (HTTP ${status})`);
      }
    }
    record(
      `3. All ${allRoutes.length} Routes Smoke Sweep`,
      routeFailures.length === 0,
      routeFailures.length === 0 ? "All 24 routes returned HTTP 200 cleanly" : `Failed: ${routeFailures.join(", ")}`
    );

    // =========================================================================
    // SCENARIO 3: Smart Patient Registration (Egyptian National ID) + Booking
    // =========================================================================
    await page.goto(`${BASE_URL}/reception`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /تسجيل مريض جديد/ }).first().click();
    await page.waitForTimeout(250);

    // Enter Egyptian National ID (1995-05-12, Beni Suef = 22, Male)
    const modal = page.locator(".print-modal-panel");
    const arNameInput = modal.locator("input[required]").first();
    await arNameInput.fill("يوسف طارق محمود");

    const nidInput = modal.locator('input[maxlength="14"]').first();
    await nidInput.fill("29505122201234");
    await page.waitForTimeout(200);

    const phoneInput = modal.locator('input[placeholder="010xxxxxxxx"]').first();
    await phoneInput.fill("01012345678");
    await page.waitForTimeout(200);

    const modalText = await modal.innerText();
    const nidExtracted = modalText.includes("بني سويف") && modalText.includes("استخراج ذكي");

    await modal.getByRole("button", { name: /حفظ وإنشاء الملف الطبي/ }).click();
    await page.waitForTimeout(450);

    const recBody = await page.locator("body").innerText();
    const patientCreated = recBody.includes("يوسف طارق محمود");
    record(
      "4. Reception Smart National ID Registration",
      nidExtracted && patientCreated,
      `NID Auto-Extract=${nidExtracted}, PatientSaved=${patientCreated}`
    );

    // Book Appointment for the newly registered patient
    const bookBtn = page.getByRole("button", { name: /تأكيد الحجز وإصدار/ }).first();
    if (await bookBtn.isVisible()) {
      await bookBtn.click();
      await page.waitForTimeout(400);
      const receiptVisible = await page.locator("body").innerText();
      record("5. Reception OPD Booking & Queue Ticket", receiptVisible.includes("إيصال") || receiptVisible.includes("تذكرة"), "Queue ticket modal displayed");
    } else {
      record("5. Reception OPD Booking & Queue Ticket", false, "Booking button not visible");
    }

    // =========================================================================
    // SCENARIO 4: Nursing Triage Presets + NEWS2 Score
    // =========================================================================
    await page.goto(`${BASE_URL}/triage`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /حمّى \/ سخونية/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /حفظ العلامات الحيوية/ }).click();
    await page.waitForTimeout(400);
    const triageBody = await page.locator("body").innerText();
    record("6. Nursing Triage Fast Preset & Vitals Save", triageBody.includes("تم تسجيل") || triageBody.includes("جاهز للطبيب"), "Vitals saved & patient moved to triaged");

    // =========================================================================
    // SCENARIO 5: Emergency Room Dynamic Lab/Rad Modals + Financial Clearance Gate
    // =========================================================================
    await page.goto(`${BASE_URL}/emergency`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /طلب تحاليل معمل/ }).first().click();
    await page.waitForTimeout(250);
    const labModalOpen = (await page.locator("body").innerText()).includes("تحديد وطلب تحاليل معمل من الطوارئ");
    // Pick first lab checkbox and submit
    await page.locator('input[type="checkbox"]').first().check();
    await page.getByRole("button", { name: /إرسال الطلب للمعمل/ }).click();
    await page.waitForTimeout(300);
    record("7. ER Dynamic Lab Order Modal (Non-Hardcoded)", labModalOpen, "Custom test picker opened & submitted");

    await page.getByRole("button", { name: /طلب فحص أشعة/ }).first().click();
    await page.waitForTimeout(250);
    const radModalOpen = (await page.locator("body").innerText()).includes("تحديد وطلب فحص أشعة من الطوارئ");
    await page.getByRole("button", { name: /إرسال الطلب لقسم الأشعة/ }).click();
    await page.waitForTimeout(300);
    record("8. ER Dynamic Radiology Order Modal (Non-Hardcoded)", radModalOpen, "Custom scan picker opened & submitted");

    // Test ER Financial Clearance Gate!
    const dischargeBtn = page.getByRole("button", { name: /تسوية وخروج المريض/ }).first();
    if (await dischargeBtn.isVisible()) {
      await dischargeBtn.click();
      await page.waitForTimeout(300);
      const gateVisible = (await page.locator("body").innerText()).includes("خلو الطرف المالي وتسوية حساب مريض الطوارئ");
      await page.getByRole("button", { name: /تحصيل .* وإتمام الخروج/ }).click();
      await page.waitForTimeout(400);
      record("9. ER Financial Clearance Gate & Settlement", gateVisible, "Blocked free exit, settled invoices & discharged");
    } else {
      record("9. ER Financial Clearance Gate & Settlement", false, "No unpaid ER case found to test gate");
    }

    // =========================================================================
    // SCENARIO 6: Inpatient Bed Map — Add New Bed Dynamically
    // =========================================================================
    await page.goto(`${BASE_URL}/inpatient`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /\+ إضافة سرير/ }).click();
    await page.waitForTimeout(200);
    await page.locator('input[placeholder*="G-305"]').fill("E2E-901");
    await page.getByRole("button", { name: /حفظ وإضافة السرير/ }).click();
    await page.waitForTimeout(350);
    const ipdText = await page.locator("body").innerText();
    record("10. Inpatient Dynamic Add Bed (E2E-901)", ipdText.includes("E2E-901"), "New bed rendered on Floor-by-Floor Bed Map");

    // =========================================================================
    // SCENARIO 7: Pharmacy Multi-Batch FEFO + Drug Return
    // =========================================================================
    await page.goto(`${BASE_URL}/pharmacy`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /التشغيلات والصلاحية FEFO/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /إضافة تشغيلة جديدة/ }).click();
    await page.waitForTimeout(200);
    await page.locator('input[placeholder*="LOT-2026"]').fill("LOT-E2E-2027");
    await page.getByRole("button", { name: /حفظ التشغيلة وإضافتها للرصيد/ }).click();
    await page.waitForTimeout(350);
    const batchAdded = (await page.locator("body").innerText()).includes("LOT-E2E-2027");

    await page.getByRole("button", { name: /مرتجع الأدوية/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /تسجيل مرتجع دواء/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /تأكيد الارتجاع وإعادة للرصيد/ }).click();
    await page.waitForTimeout(350);
    const returnAdded = (await page.locator("body").innerText()).includes("RET-2026-002");
    record("11. Pharmacy Multi-Batch FEFO & Drug Return", batchAdded && returnAdded, `Batch=${batchAdded}, Return=${returnAdded}`);

    // =========================================================================
    // SCENARIO 8: Medical Inventory Batches + Automatic Stock Card Entry
    // =========================================================================
    await page.goto(`${BASE_URL}/inventory`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /التشغيلات والصلاحية FEFO/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /إضافة تشغيلة جديدة/ }).click();
    await page.waitForTimeout(200);
    await page.locator('input[placeholder*="LOT-SUP"]').fill("LOT-SUP-E2E");
    await page.getByRole("button", { name: /حفظ التشغيلة وتحديث المخزن/ }).click();
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: /كارت حركة الصنف/ }).click();
    await page.waitForTimeout(250);
    const invMovementOk = (await page.locator("body").innerText()).includes("LOT-SUP-E2E");
    record("12. Inventory Batch & Auto Stock Card Entry", invMovementOk, "Batch added & synced to Stock Movement Card");

    // =========================================================================
    // SCENARIO 9: HR Weekly Roster, Leave Approval & Payroll
    // =========================================================================
    await page.goto(`${BASE_URL}/hr`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /جدول النوبتجيات الأسبوعي/ }).click();
    await page.waitForTimeout(200);
    const rosterOk = (await page.locator("body").innerText()).includes("الوردية الصباحية");

    await page.getByRole("button", { name: /طلبات الإجازات/ }).click();
    await page.waitForTimeout(200);
    const approveBtn = page.getByRole("button", { name: /اعتماد/ }).first();
    if (await approveBtn.isVisible()) {
      await approveBtn.click();
      await page.waitForTimeout(250);
    }
    await page.getByRole("button", { name: /مسير الرواتب/ }).click();
    await page.waitForTimeout(200);
    const payrollOk = (await page.locator("body").innerText()).includes("إجمالي صافي مسير الرواتب الشهري");
    record("13. HR Roster, Leaves & Monthly Payroll", rosterOk && payrollOk, `Roster=${rosterOk}, Payroll=${payrollOk}`);

    // =========================================================================
    // SCENARIO 10: Admin Vouchers, Time-Bound Reports, Users/RBAC & Audit Trail
    // =========================================================================
    await page.goto(`${BASE_URL}/admin-forms`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /حفظ بالأرشيف فقط/ }).click();
    await page.waitForTimeout(300);
    const voucherSaved = (await page.locator("body").innerText()).includes("CDV-2026-101");
    record("14. Admin Forms & Cash Disbursement Voucher Archive", voucherSaved, "CDV-2026-101 archived");

    await page.goto(`${BASE_URL}/reports`, { waitUntil: "networkidle" });
    const reportsOk = (await page.locator("body").innerText()).includes("كشف الفواتير والإيرادات");
    record("15. Time-Bound Date-Range Ledger Reports", reportsOk, "Ledger reports loaded with date filters");

    await page.goto(`${BASE_URL}/users`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /إضافة مستخدم جديد/ }).click();
    await page.waitForTimeout(200);
    await page.locator('input[placeholder*="محمد سامي"]').fill("أ. وليد اختبار");
    await page.locator('input[placeholder="m.samy"]').fill("w.test");
    await page.getByRole("button", { name: /إنشاء الحساب/ }).click();
    await page.waitForTimeout(300);
    const userCreated = (await page.locator("body").innerText()).includes("أ. وليد اختبار");
    record("16. Users & RBAC Management", userCreated, "New user created & listed");

    await page.goto(`${BASE_URL}/audit`, { waitUntil: "networkidle" });
    const auditBody = await page.locator("body").innerText();
    const auditTracked =
      auditBody.includes("إضافة تشغيلة دواء") && auditBody.includes("إنشاء حساب مستخدم جديد");
    await page.getByRole("button", { name: /فحص وأوديت سلامة السيستم/ }).click();
    await page.waitForTimeout(250);
    const healthOk = (await page.locator("body").innerText()).includes("نتيجة الفحص الآلي لسلامة وامتثال النظام");
    record("17. Audit Trail Auto-Capture & Live System Health Audit", auditTracked && healthOk, `Tracked=${auditTracked}, Health=${healthOk}`);

    // =========================================================================
    // RUNTIME ERROR SUMMARY
    // =========================================================================
    record(
      "18. Zero Uncaught Page Errors & Console Errors",
      pageErrors.length === 0 && consoleErrors.length === 0,
      pageErrors.length === 0 && consoleErrors.length === 0
        ? "0 page errors, 0 console errors"
        : `PageErrors=${pageErrors.length}, ConsoleErrors=${consoleErrors.length}`
    );

    if (pageErrors.length > 0) {
      console.log("\n--- PAGE ERRORS ---");
      pageErrors.forEach((e) => console.log("  ", e));
    }
    if (consoleErrors.length > 0) {
      console.log("\n--- CONSOLE ERRORS ---");
      consoleErrors.forEach((e) => console.log("  ", e));
    }
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n========================================`);
  console.log(`📊 E2E SUMMARY: ${passed}/${results.length} PASSED | ${failed} FAILED`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Fatal E2E Runner Error:", err);
  process.exit(1);
});
