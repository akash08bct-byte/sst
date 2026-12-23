import { chromium } from "playwright-core";
import express from "express";
import { randomBytes, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { once } from "node:events";
Object.assign(process.env, {
  NODE_ENV: "test",
  TEST_DB: "1",
  EMBEDDED: "1",
  KEY: randomBytes(32).toString("hex"),
});
const { default: app } = await import("../../dist/backend/src/api.js");
const { tx, add } = await import("../../dist/backend/src/db.js");
const { password } = await import("../../dist/backend/src/auth.js");
const pass = randomUUID();
await tx(async (q) => {
  for (const [name, permissions] of [
    [
      "maker",
      "branches.view branches.create farms.view finance.view finance.manage finance.create",
    ],
    ["reader", "farms.view"],
  ]) {
    const role = await add(
      q,
      "roles",
      { name, permissions, scope: "all" },
      "test",
    );
    const u = await add(
      q,
      "users",
      { employee: name, username: name, role: role.id },
      "test",
    );
    await q(
      "insert into secrets(account,password,forced) values($1,$2,false)",
      u.id,
      await password(pass),
    );
  }
});
app.use(express.static("frontend/dist"));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
process.env.ORIGIN = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  page.setDefaultTimeout(5500);
  const writes = [],
    errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  page.on("request", (r) => {
    if (
      r.method() === "POST" &&
      !/\/(tutorial|auth\/login|auth\/logout|auth\/refresh)$/.test(r.url())
    )
      writes.push(r.url());
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const guide = page.locator(".tour-card");
  const click = (name) =>
    guide.getByRole("button", { name, exact: true }).click();
  const login = async (name) => {
    await page.locator("[name=username]").fill(name);
    await page.locator("[name=password]").fill(pass);
    await page.locator("button[type=submit]").click();
    await button("Help").waitFor();
  };
  await page.goto(process.env.ORIGIN);
  await login("maker");
  await click("Start Tutorial");
  await click("Next");
  await click("Previous");
  await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 3; i++) await click("Next");
  await page.locator("[data-nav=branches]").click();
  await page.locator("[name=search]").fill("demo");
  await page.waitForFunction(
    () =>
      document.querySelector("#guide-heading")?.textContent === "Apply filters",
  );
  await page.locator("[data-guide=filter]").click();
  await click("Next");
  await page.locator("[data-guide=add]").click();
  await page.locator("dialog [name=code]").fill("TRAINING");
  await page.waitForFunction(
    () =>
      document.querySelector("#guide-heading")?.textContent ===
      "Check before saving",
  );
  await page.locator("dialog button[type=submit]").click();
  await click("Pause");
  await page.waitForTimeout(300);
  await page.reload();
  await button("Help").click();
  await click("Resume Incomplete Tutorial");
  assert.equal(await page.locator("#guide-heading").innerText(), "Farms");
  await click("Skip Tutorial");
  await page.waitForTimeout(300);
  await page.reload();
  await button("Help").click();
  await click("Replay Full Tutorial");
  let year = false;
  for (let i = 0; i < 100; i++) {
    if (await guide.getByText("Get Started").count()) break;
    const title = await page.locator("#guide-heading").innerText();
    if (title === "Add a financial year") {
      await page.locator("[data-fin=period]").click();
      year = true;
      continue;
    }
    if (await guide.getByText("Finish", { exact: true }).count())
      await click("Finish");
    else await click("Next");
  }
  assert.ok(year);
  await click("Get Started");
  await button("Sign out").click();
  await login("maker");
  await button("Help").click();
  assert.ok(await button("Resume Incomplete Tutorial").isDisabled());
  await click("Close");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-nav=farms]").click();
  await button("Help").click();
  await click("View Page-Specific Tutorial");
  await page.locator(".pointed").waitFor();
  const box = await guide.boundingBox();
  assert.ok(
    box.x >= 0 &&
      box.x + box.width <= 390 &&
      box.y >= 0 &&
      box.y + box.height <= 844,
  );
  await click("Next");
  await click("Finish");
  await click("Get Started");
  await button("Sign out").click();
  await login("reader");
  await click("Start Tutorial");
  assert.equal(await page.locator("[data-nav=finance]").count(), 0);
  await click("Skip Tutorial");
  await page.waitForTimeout(300);
  assert.deepEqual(
    (
      await tx((q) => q("select state from tutorial_progress order by state"))
    ).map((x) => x.state),
    ["completed", "skipped"],
  );
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  console.log("Onboarding browser checks passed");
} finally {
  await browser?.close();
  server.close();
}
