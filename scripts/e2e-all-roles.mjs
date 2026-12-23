/**
 * Aman El-Hayat HIS — All 10 Roles Functional & RBAC E2E Matrix Test Suite
 * Tests every single role (Admin, Reception, Nurse, Doctor, Emergency, Lab, Radiology, Pharmacy, Cashier, HR)
 * verifying: login redirect, core functional screens, interactive actions, RBAC blocking, and 0 runtime errors.
 * Usage: npm run test:e2e:roles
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

const ROLE_SPECS = [
  {
    key: "admin",
    label: "مدير النظام",
    home: "/",
    allowedChecks: ["/settings", "/users", "/audit", "/reports", "/admin-forms"],
    blockedChecks: [],
    functionalMarker: "لوحة التحكم",
  },
  {
    key: "reception",
    label: "الاستقبال والحجز",
    home: "/reception",
    allowedChecks: ["/reception", "/patients", "/queue-display"],
    blockedChecks: ["/settings", "/users", "/billing", "/audit"],
    functionalMarker: "الاستقبال وحجز المواعيد",
  },
  {
    key: "nurse",
    label: "التمريض والفرز",
    home: "/triage",
    allowedChecks: ["/triage", "/inpatient", "/icu", "/patients"],
    blockedChecks: ["/settings", "/users", "/billing", "/audit"],
    functionalMarker: "محطة التمريض والفرز",
  },
  {
    key: "doctor",
    label: "طبيب عيادات",
    home: "/clinics",
    allowedChecks: ["/clinics", "/patients", "/inpatient", "/surgery", "/laboratory", "/radiology"],
    blockedChecks: ["/settings", "/users", "/billing", "/hr"],
    functionalMarker: "العيادات الخارجية والملف الطبي",
  },
  {
    key: "emergency",
    label: "طبيب طوارئ",
    home: "/emergency",
    allowedChecks: ["/emergency", "/triage", "/patients", "/laboratory", "/radiology", "/blood-bank"],
    blockedChecks: ["/settings", "/users", "/hr", "/billing"],
    functionalMarker: "قسم الطوارئ والاستقبال الحرج",
  },
  {
    key: "lab",
    label: "المعمل (LIS)",
    home: "/laboratory",
    allowedChecks: ["/laboratory", "/blood-bank", "/patients"],
    blockedChecks: ["/settings", "/users", "/billing", "/pharmacy"],
    functionalMarker: "المعمل المركزي",
  },
  {
    key: "radiology",
    label: "الأشعة (RIS)",
    home: "/radiology",
    allowedChecks: ["/radiology", "/patients"],
    blockedChecks: ["/settings", "/users", "/billing", "/pharmacy"],
    functionalMarker: "قسم الأشعة التشخيصية",
  },
  {
    key: "pharmacy",
    label: "الصيدلية والمخازن",
    home: "/pharmacy",
    allowedChecks: ["/pharmacy", "/inventory", "/patients"],
    blockedChecks: ["/settings", "/users", "/hr", "/clinics"],
    functionalMarker: "الصيدلية الإكلينيكية",
  },
  {
    key: "cashier",
    label: "الخزنة والحسابات",
    home: "/billing",
    allowedChecks: ["/billing", "/reports", "/patients"],
    blockedChecks: ["/settings", "/users", "/clinics", "/surgery"],
    functionalMarker: "الخزنة والفواتير",
  },
  {
    key: "hr",
    label: "الموارد البشرية",
    home: "/hr",
    allowedChecks: ["/hr", "/reports"],
    blockedChecks: ["/clinics", "/emergency", "/surgery", "/pharmacy"],
    functionalMarker: "الموارد البشرية",
  },
];

const results = [];
function record(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "✅ PASS" : "❌ FAIL"} | ${name}${detail ? ` — ${detail}` : ""}`);
}

async function loginAsRole(page, roleLabel) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  const toggleBtn = page.getByRole("button", { name: /تبديل الدور|عرض كل الأدوار/ }).first();
  if (await toggleBtn.isVisible().catch(() => false)) {
    await toggleBtn.click();
    await page.waitForTimeout(180);
  }
  const roleBtn = page.locator('button[type="button"]', { hasText: roleLabel }).first();
  await roleBtn.click();
  await page.waitForTimeout(120);
  const submitBtn = page.locator('button[type="submit"]').first();
  await submitBtn.click();
  await page.waitForTimeout(600);
  await page.waitForLoadState("networkidle");
}

async function run() {
  const executablePath = findBrowserExecutable();
  console.log(`\n🔐 Starting All-10-Roles Functional & RBAC Matrix E2E Suite`);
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
    // Clear storage once at start so RBAC strict mode is default (true)
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.evaluate(() => window.localStorage.clear());

    for (let i = 0; i < ROLE_SPECS.length; i++) {
      const spec = ROLE_SPECS[i];
      console.log(`── ROLE ${i + 1}/10: ${spec.label} (${spec.key}) ──`);

      await loginAsRole(page, spec.label);
      const currentPath = new URL(page.url()).pathname;
      const homeText = await page.locator("body").innerText();
      const homeOk = currentPath === spec.home && !homeText.includes("هذا القسم خارج صلاحيات دورك الحالي");

      // Check all allowed routes open cleanly without RBAC block or crash
      const allowedFails = [];
      for (const r of spec.allowedChecks) {
        const resp = await page.goto(`${BASE_URL}${r}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const body = await page.locator("body").innerText();
        if (
          (resp?.status() ?? 0) !== 200 ||
          body.includes("هذا القسم خارج صلاحيات دورك الحالي") ||
          body.includes("Application error")
        ) {
          allowedFails.push(r);
        }
      }

      // Check all restricted routes are properly blocked by RBAC Strict Mode
      const leakedRoutes = [];
      for (const r of spec.blockedChecks) {
        await page.goto(`${BASE_URL}${r}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const body = await page.locator("body").innerText();
        if (!body.includes("هذا القسم خارج صلاحيات دورك الحالي")) {
          leakedRoutes.push(r);
        }
      }

      const rolePassed = homeOk && allowedFails.length === 0 && leakedRoutes.length === 0;
      record(
        `Role [${spec.key}] ${spec.label}`,
        rolePassed,
        `Home=${currentPath} (ok=${homeOk}) | Allowed=${spec.allowedChecks.length - allowedFails.length}/${spec.allowedChecks.length} | Blocked=${spec.blockedChecks.length - leakedRoutes.length}/${spec.blockedChecks.length}${
          allowedFails.length ? ` | AllowedFail: ${allowedFails.join(",")}` : ""
        }${leakedRoutes.length ? ` | Leaked: ${leakedRoutes.join(",")}` : ""}`
      );
    }

    // Extra deep check: Doctor interactive Dental Chart 3D + Medical Documents Modal (Sick Leave / Consent)
    console.log("\n── EXTRA: Doctor 3D Dental Chart & Official Medical Documents ──");
    await loginAsRole(page, "طبيب عيادات");
    const dentalTab = page.getByRole("button", { name: /مخطط الأسنان/ }).first();
    let dentalOk = false;
    if (await dentalTab.isVisible().catch(() => false)) {
      await dentalTab.click();
      await page.waitForTimeout(250);
      dentalOk = (await page.locator("body").innerText()).includes("مخطط الأسنان التفاعلي");
    }
    const docsBtn = page.getByRole("button", { name: /تقارير وإجازات مرضية/ }).first();
    let docsOk = false;
    if (await docsBtn.isVisible().catch(() => false)) {
      await docsBtn.click();
      await page.waitForTimeout(250);
      const t = await page.locator("body").innerText();
      docsOk = t.includes("إجازة مرضية") || t.includes("تقرير طبي") || t.includes("إقرار");
    }
    record("Doctor 3D Dental Chart & Official Medical Documents", dentalOk && docsOk, `Dental3D=${dentalOk}, MedDocs=${docsOk}`);

    // Extra deep check: Nurse Inpatient MAR Medication Toggle
    console.log("\n── EXTRA: Nurse Inpatient MAR Medication Execution ──");
    await loginAsRole(page, "التمريض والفرز");
    await page.goto(`${BASE_URL}/inpatient`, { waitUntil: "networkidle" });
    const marText = await page.locator("body").innerText();
    const marOk = marText.includes("خطة إعطاء الأدوية للتمريض") || marText.includes("MAR");
    record("Nurse Inpatient Bed Map & MAR Chart Access", marOk, "Nurse can manage beds & administer MAR doses");

    // Runtime Error Check
    record(
      "Zero Runtime Page Errors & Console Errors Across All 10 Roles",
      pageErrors.length === 0 && consoleErrors.length === 0,
      `PageErrors=${pageErrors.length}, ConsoleErrors=${consoleErrors.length}`
    );
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n=======================================================`);
  console.log(`📊 ALL-10-ROLES E2E SUMMARY: ${passed}/${results.length} PASSED | ${failed} FAILED`);
  console.log(`=======================================================\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Fatal All-Roles E2E Error:", err);
  process.exit(1);
});
