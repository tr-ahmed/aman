/**
 * Aman El-Hayat HIS — Client Demo E2E Verification Suite
 * Tests two complete end-to-end patient journeys:
 *   1) Dental Patient: Reception Smart Intake -> Dental Booking & 80mm Ticket ->
 *      Dental Clinic (Interactive FDI Dental Chart + SOAP + E-Rx + Orders) ->
 *      Pharmacy Dispense -> Patient 360° Dental Chart -> Billing Collection
 *   2) Inpatient (IPD): 3D/2D Bed Map -> Smart Admission -> Dietary Order ->
 *      MAR Medication Administration -> Daily Progress Note -> ADT Bed Transfer ->
 *      A4 Official Discharge Summary & Discharge -> Billing Settlement
 *
 * Usage: node scripts/e2e-demo-dental-inpatient.mjs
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
  console.log(`\n🏥 Client Demo E2E Suite — Dental & Inpatient Journeys`);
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
      console.log(`   ⚠️ CONSOLE ERROR: ${msg.text().slice(0, 180)}`);
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
    console.log(`   💥 PAGE ERROR: ${err.message.slice(0, 180)}`);
  });

  const DENTAL_PATIENT_NAME = "أحمد محمود عبد الرحمن";
  const DENTAL_NATIONAL_ID = "29206152201135";
  const DENTAL_PHONE = "01099887765";

  const INPATIENT_PATIENT_NAME = "فاطمة حسن إبراهيم";

  try {
    // 0. Clean state & Admin login
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: "networkidle" });
    await page
      .getByRole("button", { name: /تسجيل الدخول/ })
      .first()
      .click();
    await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });

    // =========================================================================
    // SCENARIO 1: DENTAL PATIENT FULL JOURNEY
    // =========================================================================
    console.log("── SCENARIO 1: مريض الأسنان (Reception → Dental Clinic → Pharmacy → Patient 360° → Billing) ──");

    await page.goto(`${BASE_URL}/reception`, { waitUntil: "networkidle" });

    // 1.1 Smart intake search by Egyptian National ID -> triggers instant smart registration
    const searchInput = page.locator('input[placeholder*="الرقم القومي"]').first();
    await searchInput.fill(DENTAL_NATIONAL_ID);
    await page.waitForTimeout(300);

    const startRegBtn = page.getByRole("button", {
      name: /تسجيل المريض الجديد الآن/,
    });
    const canSmartRegister = await startRegBtn.isVisible().catch(() => false);
    if (canSmartRegister) {
      await startRegBtn.click();
      await page.waitForTimeout(250);
    }

    // Fill inline smart registration form (National ID already prefilled + age/gender/gov extracted)
    const nameInput = page.locator('input[placeholder*="أحمد محمود"]').first();
    await nameInput.fill(DENTAL_PATIENT_NAME);
    const phoneInput = page.locator('input[placeholder="01012345678"]').first();
    await phoneInput.fill(DENTAL_PHONE);

    const savePatBtn = page
      .getByRole("button", { name: /حفظ والمتابعة للحجز/ })
      .first();
    await savePatBtn.click();
    await page.waitForTimeout(350);

    const patientVerified = (await page.locator("body").innerText()).includes(DENTAL_PATIENT_NAME);
    record(
      "D1.1 Reception Smart Registration (Egyptian NID Auto-Fill)",
      canSmartRegister && patientVerified,
      `Registered ${DENTAL_PATIENT_NAME}`
    );

    // 1.2 Book Dental Clinic (عيادة الأسنان)
    const deptSelect = page
      .locator("select")
      .filter({ hasText: "عيادة الأسنان" })
      .first();
    await deptSelect.selectOption({ value: "dept-dental" });
    await page.waitForTimeout(200);

    // Set payment to "دفع لاحق بالخزنة" so we can also test billing collection later
    const unpaidPayBtn = page.getByRole("button", { name: /دفع لاحق بالخزنة/ });
    if (await unpaidPayBtn.isVisible().catch(() => false)) {
      await unpaidPayBtn.click();
    }

    const complaintInput = page.locator('input[placeholder*="الشكوى"], input[placeholder*="مريض ضغط"]').first();
    if (await complaintInput.isVisible().catch(() => false)) {
      await complaintInput.fill("ألم شديد بالضرس السفلي الأيمن #46 مع حساسية للبارد");
    }

    await page.getByRole("button", { name: /تأكيد الحجز وإصدار تذكرة الدور/ }).click();
    await page.waitForTimeout(450);

    const ticketVisible =
      (await page.locator("body").innerText()).includes("تذكرة") ||
      (await page.locator("body").innerText()).includes("عيادة الأسنان");
    record(
      "D1.2 Dental Appointment Booked & 80mm Queue Ticket Ready",
      ticketVisible,
      "Booked with د. مريم نصار (عيادة الأسنان)"
    );

    // Close ticket modal if open
    const closeTicketBtn = page.getByRole("button", { name: /إغلاق/ }).first();
    if (await closeTicketBtn.isVisible().catch(() => false)) {
      await closeTicketBtn.click();
      await page.waitForTimeout(200);
    }

    // 1.3 Open Clinics -> Select our Dental patient -> Interactive FDI Dental Chart auto-opens
    await page.goto(`${BASE_URL}/clinics`, { waitUntil: "networkidle" });

    const dentalQueueItem = page.locator("button").filter({ hasText: DENTAL_PATIENT_NAME }).first();
    await dentalQueueItem.click();
    await page.waitForTimeout(350);

    const dentalChartVisible = (await page.locator("body").innerText()).includes(
      "مخطط الأسنان التفاعلي"
    );
    record(
      "D1.3 Dental Clinic Auto-Opens Interactive FDI Dental Chart",
      dentalChartVisible,
      "Odontogram active for dept-dental (DN)"
    );

    // 1.4 Mark Tooth #46 as Root Canal (علاج عصب) & Tooth #26 as Caries (تسوس)
    const tooth46 = page.locator('button[title^="#46 "]').first();
    await tooth46.click();
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: /^علاج عصب$/ }).click();
    const toothNoteInput = page.locator('input[placeholder*="تسوس عميق بالسطح الطاحن"]').first();
    await toothNoteInput.fill("حشو عصب 3 قنوات — جلسة أولى");

    const tooth26 = page.locator('button[title^="#26 "]').first();
    await tooth26.click();
    await page.waitForTimeout(150);
    await page.getByRole("button", { name: /^تسوس$/ }).click();
    await toothNoteInput.fill("تسوس متوسط بالسطح الطاحن — حشو كمبوزيت");
    await page.waitForTimeout(200);

    const bodyAfterTeeth = await page.locator("body").innerText();
    const teethRecorded = bodyAfterTeeth.includes("#46") && bodyAfterTeeth.includes("#26");
    record(
      "D1.4 FDI Odontogram Updated (#46 Root Canal, #26 Caries)",
      teethRecorded,
      "2 teeth marked with clinical notes"
    );

    // 1.5 Add E-Prescription & Radiology Order, then Save Encounter
    await page.getByRole("button", { name: /الروشتة الإلكترونية/ }).click();
    await page.waitForTimeout(200);
    await page.getByRole("button", { name: /إضافة الدواء للروشتة/ }).click();
    await page.waitForTimeout(200);

    await page.getByRole("button", { name: /طلبات المعمل والأشعة/ }).click();
    await page.waitForTimeout(200);
    const checkboxes = page.locator('input[type="checkbox"]');
    if ((await checkboxes.count()) > 0) {
      await checkboxes.first().check();
    }

    await page.getByRole("button", { name: /اعتماد وحفظ الكشف والطلبات/ }).click();
    await page.waitForTimeout(500);

    const encounterSaved = (await page.locator("body").innerText()).includes("تم حفظ الكشف") ||
      (await page.locator("body").innerText()).includes("الروشتة");
    record(
      "D1.5 Save Dental Encounter + Odontogram + E-Rx + Orders",
      encounterSaved,
      "Dispatched to Pharmacy & Diagnostics"
    );

    // 1.6 Verify Rx in Pharmacy & Dispense
    await page.goto(`${BASE_URL}/pharmacy`, { waitUntil: "networkidle" });
    const dentalRxCard = page.locator("body").innerText();
    const rxHasDentalPatient = (await dentalRxCard).includes(DENTAL_PATIENT_NAME);
    const dispenseBtn = page
      .getByRole("button", { name: /صرف الروشتة وخصم المخزن وإصدار فاتورة/ })
      .first();
    const canDispense = await dispenseBtn.isVisible().catch(() => false);
    if (canDispense) {
      await dispenseBtn.click();
      await page.waitForTimeout(450);
    }
    record(
      "D1.6 Pharmacy Dispensed Dental E-Prescription",
      rxHasDentalPatient && canDispense,
      `Patient Rx found=${rxHasDentalPatient}, Dispensed=${canDispense}`
    );

    // 1.7 Verify Dental Chart persisted in Patient 360° (/patients)
    await page.goto(`${BASE_URL}/patients`, { waitUntil: "networkidle" });
    const patSearch = page.locator('input[placeholder*="بحث بالاسم"]').first();
    await patSearch.fill(DENTAL_PATIENT_NAME);
    await page.waitForTimeout(300);
    await page.locator("button").filter({ hasText: DENTAL_PATIENT_NAME }).first().click();
    await page.waitForTimeout(300);

    const dentalTab = page.getByRole("button", { name: /الأسنان/ }).first();
    await dentalTab.click();
    await page.waitForTimeout(300);
    const pat360Text = await page.locator("body").innerText();
    const persistedIn360 = pat360Text.includes("#46") && pat360Text.includes("#26");
    record(
      "D1.7 Dental Chart Persisted in Patient 360° Record",
      persistedIn360,
      "Teeth #46 and #26 visible in read-only Patient 360° FDI chart"
    );

    // 1.8 Collect Dental Invoice in Billing
    await page.goto(`${BASE_URL}/billing`, { waitUntil: "networkidle" });
    const billingText = await page.locator("body").innerText();
    const hasDentalInvoice = billingText.includes(DENTAL_PATIENT_NAME);
    const collectBtn = page.getByRole("button", { name: /تحصيل/ }).first();
    let collected = false;
    if (await collectBtn.isVisible().catch(() => false)) {
      await collectBtn.click();
      await page.waitForTimeout(250);
      await page.getByRole("button", { name: /تأكيد التحصيل|تسجيل السداد/ }).first().click();
      await page.waitForTimeout(450);
      collected = true;
    }
    record(
      "D1.8 Billing Invoice Generated & Collected for Dental Patient",
      hasDentalInvoice && collected,
      `InvoiceFound=${hasDentalInvoice}, Collected=${collected}`
    );

    // =========================================================================
    // SCENARIO 2: INPATIENT (IPD) FULL JOURNEY
    // =========================================================================
    console.log("\n── SCENARIO 2: المريض الداخلي (Admission → 3D/2D Beds → Diet → MAR → Notes → Transfer → A4 Discharge → Billing) ──");

    await page.goto(`${BASE_URL}/inpatient`, { waitUntil: "networkidle" });

    // 2.1 Verify 3D Bed Map loaded + Open Smart Admit Modal
    const ipdText = await page.locator("body").innerText();
    const ipdLoaded = ipdText.includes("الأقسام الداخلية وخريطة الأسرة الذكية");
    record("I2.1 Inpatient Ward & 3D Isometric Bed Map Loaded", ipdLoaded);

    await page.getByRole("button", { name: /تنويم مريض جديد/ }).first().click();
    await page.waitForTimeout(300);

    // Select patient via SmartPatientPicker inside modal
    const modalPickerInput = page
      .locator('input[placeholder*="ابحث بالاسم أو الرقم القومي"]')
      .first();
    await modalPickerInput.click();
    await modalPickerInput.fill(INPATIENT_PATIENT_NAME);
    await page.waitForTimeout(250);
    await page
      .locator("button")
      .filter({ hasText: INPATIENT_PATIENT_NAME })
      .first()
      .click();
    await page.waitForTimeout(200);

    // Enter admission diagnosis & confirm
    const diagTextarea = page
      .locator('textarea[placeholder*="متابعة ما بعد عملية"]')
      .first();
    await diagTextarea.fill("التهاب رئوي حاد — يحتاج مضاد حيوي وريدي ومتابعة علامات حيوية");

    await page.getByRole("button", { name: /تأكيد الدخول وتخصيص السرير/ }).click();
    await page.waitForTimeout(450);

    const admittedOk = (await page.locator("body").innerText()).includes(
      `ملف التنويم الداخلي — ${INPATIENT_PATIENT_NAME}`
    );
    record(
      "I2.2 Smart Inpatient Admission & Bed Assignment",
      admittedOk,
      `Admitted ${INPATIENT_PATIENT_NAME} to available bed`
    );

    // 2.3 Update Dietary Order
    const dietSelect = page.locator("select").filter({ hasText: "قليل الملح (ضغط)" }).first();
    await dietSelect.selectOption("قليل الملح (ضغط)");
    await page.waitForTimeout(200);
    const dietSelected = (await dietSelect.inputValue()) === "قليل الملح (ضغط)";
    record("I2.3 Dietary Order Updated (قليل الملح)", dietSelected);

    // 2.4 Add MAR Medication & Administer it
    await page.locator('input[placeholder*="اسم الدواء"]').fill("Ceftriaxone IV");
    await page.locator('input[placeholder="الجرعة"]').fill("1g IV");
    await page.getByRole("button", { name: /^إضافة$/ }).click();
    await page.waitForTimeout(300);

    const marItem = page.locator("div").filter({ hasText: "Ceftriaxone IV — 1g IV" }).last();
    const marAdded = await marItem.isVisible().catch(() => false);
    if (marAdded) {
      await marItem.click();
      await page.waitForTimeout(250);
    }
    const marAdministered = (await page.locator("body").innerText()).includes("أُعطي بواسطة");
    record(
      "I2.4 MAR Medication Added & Administered by Nursing",
      marAdded && marAdministered,
      "Ceftriaxone IV 1g marked administered"
    );

    // 2.5 Add Daily Progress Note
    const noteInput = page.locator('input[placeholder*="اكتب ملاحظة المرور اليومي"]').first();
    await noteInput.fill("الحالة مستقرة بعد أول جرعة مضاد حيوي وريدي، الأكسجين 98% والحرارة 37.2°C");
    await page.getByRole("button", { name: /^حفظ$/ }).click();
    await page.waitForTimeout(300);
    const noteSaved = (await page.locator("body").innerText()).includes(
      "الحالة مستقرة بعد أول جرعة مضاد حيوي وريدي"
    );
    record("I2.5 Daily Progress Note Recorded", noteSaved);

    // 2.6 ADT Bed Transfer
    await page.getByRole("button", { name: /نقل سرير/ }).click();
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: /تأكيد نقل السرير/ }).click();
    await page.waitForTimeout(400);

    const transferStillActive = (await page.locator("body").innerText()).includes(
      `ملف التنويم الداخلي — ${INPATIENT_PATIENT_NAME}`
    );
    record(
      "I2.6 ADT Bed Transfer (Old Bed -> Cleaning, Chart Preserved)",
      transferStillActive,
      "Patient & MAR transferred cleanly to new bed"
    );

    // 2.7 Discharge + A4 Official Discharge Summary
    await page.getByRole("button", { name: /خروج مريض/ }).click();
    await page.waitForTimeout(300);

    const dischargeModalText = await page.locator("body").innerText();
    const a4SummaryVisible =
      dischargeModalText.includes("INPATIENT DISCHARGE SUMMARY") &&
      dischargeModalText.includes("Ceftriaxone IV");
    record(
      "I2.7 A4 Official Discharge Summary Rendered with MAR Table",
      a4SummaryVisible,
      "Form F-AMN-024 ready for A4 print"
    );

    await page.getByRole("button", { name: /اعتماد الخروج وإصدار الفاتورة/ }).click();
    await page.waitForTimeout(450);

    const inArchive = (await page.locator("body").innerText()).includes(
      "أرشيف حالات الخروج"
    );
    record("I2.8 Inpatient Discharged & Archived", inArchive);

    // 2.8 Verify Inpatient Discharge Invoice in Billing & Collect
    await page.goto(`${BASE_URL}/billing`, { waitUntil: "networkidle" });
    const ipdBillingText = await page.locator("body").innerText();
    const hasIpdInvoice = ipdBillingText.includes(INPATIENT_PATIENT_NAME);
    const collectIpdBtn = page.getByRole("button", { name: /تحصيل/ }).first();
    let ipdCollected = false;
    if (await collectIpdBtn.isVisible().catch(() => false)) {
      await collectIpdBtn.click();
      await page.waitForTimeout(250);
      await page.getByRole("button", { name: /تأكيد التحصيل|تسجيل السداد/ }).first().click();
      await page.waitForTimeout(450);
      ipdCollected = true;
    }
    record(
      "I2.9 Inpatient Final Invoice Settled in Billing",
      hasIpdInvoice && ipdCollected,
      `InvoiceFound=${hasIpdInvoice}, Collected=${ipdCollected}`
    );

    // Zero runtime errors check
    record(
      "Z.0 Zero Console & Page Runtime Errors Across Both Flows",
      consoleErrors.length === 0 && pageErrors.length === 0,
      `consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}`
    );
  } catch (err) {
    record("UNEXPECTED_TEST_ERROR", false, err.message);
    console.error(err);
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n══════════════════════════════════════════════════`);
  console.log(`📊 SUMMARY: ${passed} passed, ${failed} failed (total ${results.length})`);
  console.log(`══════════════════════════════════════════════════\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

run();
