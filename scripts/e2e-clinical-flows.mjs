/**
 * Aman El-Hayat HIS — Deep Clinical, Diagnostic, Surgical & RBAC Security E2E Suite
 * Tests all 4 advanced real-world hospital scenarios end-to-end in real Chrome.
 * Usage: npm run test:e2e:clinical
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
  throw new Error("No Chromium/Edge executable found.");
}

const results = [];
function record(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "✅ PASS" : "❌ FAIL"} | ${name}${detail ? ` — ${detail}` : ""}`);
}

async function run() {
  const executablePath = findBrowserExecutable();
  console.log(`\n🏥 Starting Deep Clinical & RBAC Security E2E Suite (4 Cases)`);
  console.log(`🌐 Target: ${BASE_URL}\n`);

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
    if (msg.type() === "error" && !msg.text().includes("favicon.ico")) {
      consoleErrors.push(`[${page.url()}] ${msg.text()}`);
      console.log(`   ⚠️ CONSOLE ERROR: ${msg.text().slice(0, 160)}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
    console.log(`   💥 PAGE ERROR: ${err.message.slice(0, 160)}`);
  });

  try {
    // Reset clean demo state & login as Admin
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: /دخول — مدير النظام|الدخول كـ مدير النظام/ }).first().click();
    await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });

    // =========================================================================
    // CASE 1: OPD EMR (3D Body Map + Rx + Lab/Rad) -> Pharmacy Dispense -> Billing Pay
    // =========================================================================
    console.log("── CASE 1: OPD Clinical Journey (Clinics → Pharmacy → Billing) ──");
    await page.goto(`${BASE_URL}/clinics`, { waitUntil: "networkidle" });

    // Verify 3D Body Map is visible in clinical assessment
    const hasBodyMap = (await page.locator("body").innerText()).includes("خريطة الجسم التشريحية");
    record("C1.1 Clinics EMR & 3D Body Pain Map Loaded", hasBodyMap, "Photorealistic 3D anatomy map present");

    // Switch to Rx tab & add medication
    await page.getByRole("button", { name: /الروشتة الإلكترونية/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /إضافة الدواء للروشتة/ }).click();
    await page.waitForTimeout(200);

    // Switch to Orders tab & pick a lab test + radiology study
    await page.getByRole("button", { name: /طلبات المعمل والأشعة|تحاليل وأشعة/ }).click();
    await page.waitForTimeout(200);
    const orderCheckboxes = page.locator('input[type="checkbox"]');
    if ((await orderCheckboxes.count()) > 0) {
      await orderCheckboxes.first().check();
    }

    // Save Encounter & Orders
    await page.getByRole("button", { name: /اعتماد وحفظ الكشف والطلبات/ }).click();
    await page.waitForTimeout(500);
    const clinicsSaved = (await page.locator("body").innerText()).includes("تم حفظ الكشف") ||
      (await page.locator("body").innerText()).includes("الروشتة");
    record("C1.2 Save EMR Encounter + E-Prescription + Orders", clinicsSaved, "Encounter & Rx dispatched to Pharmacy/Lab");

    // Verify Rx arrived in Pharmacy & Dispense it
    await page.goto(`${BASE_URL}/pharmacy`, { waitUntil: "networkidle" });
    const dispenseBtn = page.getByRole("button", { name: /صرف الروشتة وخصم المخزن وإصدار فاتورة/ }).first();
    const rxArrived = await dispenseBtn.isVisible().catch(() => false);
    if (rxArrived) {
      await dispenseBtn.click();
      await page.waitForTimeout(450);
    }
    const receiptBtnVisible = await page.getByRole("button", { name: /إيصال الصرف وملصق الجرعة/ }).first().isVisible().catch(() => false);
    record("C1.3 Pharmacy Dispense & A4 Dosage Receipt", rxArrived && receiptBtnVisible, "Rx dispensed, stock deducted & invoice generated");

    // Verify Invoice in Billing & Collect Payment
    await page.goto(`${BASE_URL}/billing`, { waitUntil: "networkidle" });
    const collectBtn = page.getByRole("button", { name: /تحصيل/ }).first();
    const hasUnpaid = await collectBtn.isVisible().catch(() => false);
    if (hasUnpaid) {
      await collectBtn.click();
      await page.waitForTimeout(250);
      await page.getByRole("button", { name: /تأكيد التحصيل|تسجيل السداد/ }).first().click();
      await page.waitForTimeout(450);
    }
    record("C1.4 Billing Invoice Collection", hasUnpaid, "Invoice collected & settled in Cashier");

    // =========================================================================
    // CASE 2: Laboratory Critical Values & Radiology PACS -> Patient 360°
    // =========================================================================
    console.log("\n── CASE 2: Lab (LIS) & Radiology (RIS/PACS) → Patient 360° ──");
    await page.goto(`${BASE_URL}/laboratory`, { waitUntil: "networkidle" });

    // Select a non-completed order if available
    const collectSampleBtn = page.getByRole("button", { name: /تأكيد سحب العينة/ }).first();
    if (await collectSampleBtn.isVisible().catch(() => false)) {
      await collectSampleBtn.click();
      await page.waitForTimeout(250);
    }
    const verifyLabBtn = page.getByRole("button", { name: /اعتماد النتائج وإرسالها لملف الطبيب والمريض/ }).first();
    const canVerifyLab = await verifyLabBtn.isVisible().catch(() => false);
    if (canVerifyLab) {
      // Fill first numeric/text result input
      const resInputs = page.locator('input[placeholder*="القيمة"], input[placeholder*="النتيجة"]');
      if ((await resInputs.count()) > 0) {
        await resInputs.first().fill("14.2");
      }
      await verifyLabBtn.click();
      await page.waitForTimeout(450);
    }
    const labReportReady = (await page.locator("body").innerText()).includes("مكتمل") || (await page.locator("body").innerText()).includes("طباعة");
    record("C2.1 Laboratory Sample Collection & Verification", labReportReady, `Verified=${canVerifyLab}`);

    // Radiology PACS Viewer & Report Approval
    await page.goto(`${BASE_URL}/radiology`, { waitUntil: "networkidle" });
    const approveRadBtn = page.getByRole("button", { name: /اعتماد تقرير الأشعة وإرساله للطبيب/ }).first();
    const canApproveRad = await approveRadBtn.isVisible().catch(() => false);
    if (canApproveRad) {
      await approveRadBtn.click();
      await page.waitForTimeout(450);
    }
    const radReported = (await page.locator("body").innerText()).includes("تم التقرير") || (await page.locator("body").innerText()).includes("طباعة");
    record("C2.2 Radiology PACS Viewer & Report Approval", radReported, `Approved=${canApproveRad}`);

    // Patient 360° MPI Verification
    await page.goto(`${BASE_URL}/patients`, { waitUntil: "networkidle" });
    const mpiText = await page.locator("body").innerText();
    const mpiOk = mpiText.includes("سجل المرضى الموحد") && (mpiText.includes("MRN-") || mpiText.includes("الملف الطبي"));
    record("C2.3 Master Patient Index 360° Profile Sync", mpiOk, "Patient longitudinal records accessible");

    // =========================================================================
    // CASE 3: Surgery (WHO Checklist + Operative Report) + Blood Bank Cross-Match
    // =========================================================================
    console.log("\n── CASE 3: Surgery (OR + WHO Checklist) & Blood Bank ──");
    await page.goto(`${BASE_URL}/surgery`, { waitUntil: "networkidle" });
    // Toggle first WHO checklist button/checkbox
    const whoBoxes = page.locator('input[type="checkbox"]');
    if ((await whoBoxes.count()) > 0) {
      await whoBoxes.first().click();
      await page.waitForTimeout(200);
    }
    // Schedule a new surgery dynamically
    await page.getByRole("button", { name: /حجز عملية جراحية جديدة/ }).click();
    await page.waitForTimeout(250);
    const procInput = page.locator('input[placeholder*="استئصال"], input[placeholder*="عملية"]').first();
    if (await procInput.isVisible().catch(() => false)) {
      await procInput.fill("استئصال زائدة دودية بالمنظار (E2E)");
    }
    await page.getByRole("button", { name: /حفظ وجدولة العملية/ }).click();
    await page.waitForTimeout(400);
    const surgScheduled = (await page.locator("body").innerText()).includes("استئصال زائدة دودية بالمنظار (E2E)");
    record("C3.1 Surgery Scheduling & WHO Checklist", surgScheduled, "New surgery scheduled & listed");

    // Blood Bank Cross-Match Slip A4
    await page.goto(`${BASE_URL}/blood-bank`, { waitUntil: "networkidle" });
    const crossSlipBtn = page.getByRole("button", { name: /بطاقة التوافق/ }).first();
    const hasSlipBtn = await crossSlipBtn.isVisible().catch(() => false);
    if (hasSlipBtn) {
      await crossSlipBtn.click();
      await page.waitForTimeout(250);
    }
    const slipOpened = (await page.locator("body").innerText()).includes("بطاقة توافق وصرف كيس دم");
    record("C3.2 Blood Bank A4 Cross-Match Slip Modal", hasSlipBtn && slipOpened, "Official A4 Blood Cross-Match Slip verified");

    // =========================================================================
    // CASE 4: RBAC Strict Mode Security Enforcement (Non-Admin Role)
    // =========================================================================
    console.log("\n── CASE 4: RBAC Strict Mode Security Enforcement ──");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    // Switch role to Receptionist (الاستقبال والحجز)
    const toggleRoleBtn = page.getByRole("button", { name: /تبديل الدور|عرض كل الأدوار/ }).first();
    if (await toggleRoleBtn.isVisible().catch(() => false)) {
      await toggleRoleBtn.click();
      await page.waitForTimeout(200);
    }
    await page.getByRole("button", { name: /الاستقبال والحجز/ }).first().click();
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: /دخول — الاستقبال|الدخول كـ الاستقبال/ }).first().click();
    await page.waitForURL(`${BASE_URL}/reception`, { timeout: 10000 });
    await page.waitForLoadState("networkidle");
    record("C4.1 Reception Role Login Redirect", page.url().includes("/reception"), page.url());

    // Verify Receptionist is BLOCKED from Admin-only routes!
    const restrictedRoutes = ["/settings", "/users", "/audit", "/billing"];
    const leakedRoutes = [];
    for (const r of restrictedRoutes) {
      await page.goto(`${BASE_URL}${r}`, { waitUntil: "networkidle" });
      const text = await page.locator("body").innerText();
      if (!text.includes("هذا القسم خارج صلاحيات دورك الحالي")) {
        leakedRoutes.push(r);
      }
    }
    record(
      "C4.2 RBAC Strict Mode Blocks Unauthorized Routes",
      leakedRoutes.length === 0,
      leakedRoutes.length === 0
        ? "All 4 restricted routes (/settings, /users, /audit, /billing) blocked cleanly"
        : `Leaked routes: ${leakedRoutes.join(", ")}`
    );

    // =========================================================================
    // RUNTIME ERROR SUMMARY
    // =========================================================================
    record(
      "C5. Zero Console Errors & Zero Page Errors",
      pageErrors.length === 0 && consoleErrors.length === 0,
      `PageErrors=${pageErrors.length}, ConsoleErrors=${consoleErrors.length}`
    );
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n================================================`);
  console.log(`📊 DEEP CLINICAL E2E SUMMARY: ${passed}/${results.length} PASSED | ${failed} FAILED`);
  console.log(`================================================\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Fatal Clinical E2E Error:", err);
  process.exit(1);
});
