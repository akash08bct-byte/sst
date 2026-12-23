import {
  pass,
  require,
  origin,
  login,
  roles,
  branches,
  users,
  server,
} from "./fixture.mjs";
import assert from "node:assert/strict";
const browser = await require("playwright-core").chromium.launch({
  channel: "chrome",
  headless: true,
});
try {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  page.setDefaultTimeout(6000);
  await login(
    "Admin",
    async (body) =>
      (
        await (
          await page.request.post(origin + "/api/v1/auth/login", {
            headers: { "X-SST": "1" },
            data: body,
          })
        ).json()
      ).data,
  );
  await page.goto(origin);
  await page.getByRole("button", { name: "Skip Tutorial" }).click();
  await page.locator("[data-nav=roles]").click();
  const row = page.locator("tbody tr").filter({ hasText: "Branch Manager" });
  await row.waitFor();
  assert.ok(!(await row.innerText()).includes("branches.view"));
  const manager = await browser.newContext();
  const base = origin + "/api/v1/";
  const headers = { "X-SST": "1", "Idempotency-Key": crypto.randomUUID() };
  await login(
    "DManager",
    async (data) =>
      (
        await (
          await manager.request.post(base + "auth/login", { headers, data })
        ).json()
      ).data,
  );
  const url = base + "roles/" + roles["Branch Manager"] + "/edit";
  const data = { version: 1, permissions: "*" };
  assert.equal(
    (await manager.request.post(url, { headers, data })).status(),
    403,
  );
  assert.equal((await page.request.post(url, { headers, data })).status(), 422);
  assert.equal((await manager.request.get(base + "farms")).status(), 403);
  const trigger = row.getByRole("button", { name: /Actions for/ });
  await trigger.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await trigger.click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const dialog = page.locator("dialog[open]");
  await dialog
    .getByRole("group", { name: "Farms", exact: true })
    .getByLabel("View")
    .check();
  await dialog.locator("[type=submit]").click();
  await dialog.waitFor({ state: "hidden" });
  await row.getByText("Farms", { exact: true }).waitFor();
  const result = await manager.request.get(base + "farms");
  assert.equal(result.status(), 200);
  const records = (await result.json()).data;
  assert.ok(records.length && records.every((r) => r.branch === branches.D));
  await page.setViewportSize({ width: 390, height: 760 });
  await page.locator("[data-guide=add]").click();
  await dialog.locator("[name=name]").fill("Farm viewer");
  await dialog.locator("[name=scope]").selectOption("assigned");
  await dialog
    .getByRole("group", { name: "Farms", exact: true })
    .getByLabel("View")
    .check();
  await dialog.locator("[type=submit]").click();
  await page.getByText("Farm viewer", { exact: true }).waitFor();
  console.log(
    "Role editor, mobile creation, branch isolation, escalation denial passed",
  );
} finally {
  await browser.close();
  server.close();
}
