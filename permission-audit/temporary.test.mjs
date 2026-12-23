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
  await page.locator("[data-nav=users]").click();
  const gate = page.locator("input[name=currentPassword]");
  await gate.fill(pass);
  const response = page.waitForResponse((r) =>
    r.url().endsWith("/user-visit/unlock"),
  );
  await page.getByRole("button", { name: "Open Users" }).click();
  const { visit } = (await (await response).json()).data;
  const search = page.getByPlaceholder("Search records");
  await search.fill("no-such-user-test");
  await page.getByText("No matching records").waitFor();
  await search.fill("regional");
  await page
    .getByRole("button", { name: "Workflow for Regional", exact: true })
    .waitFor();
  assert.equal(await page.locator("tbody tr").count(), 1);
  await search.clear();
  await page
    .getByRole("button", { name: "Workflow for M1", exact: true })
    .waitFor();
  console.log("Live search and clear passed");
  await page.locator("[data-guide=add]").click();
  const form = page.locator("dialog[open]");
  await form.locator("[name=employee]").fill("TMP001");
  await form.locator("[name=username]").fill("temporary-test");
  await form.locator("[name=role]").selectOption(roles.Supervisor);
  await form.locator("[name=branch]").selectOption(branches.D);
  assert.equal(await form.locator("[name=currentPassword]").count(), 0);
  await form.locator("[type=submit]").click();
  assert.ok((await form.locator("code").innerText()).length === 24);
  await form.getByText("Hide Password").click();
  console.log("Account creation passed");
  const row = page.locator("tr").filter({
    has: page.getByRole("button", {
      name: "Workflow for temporary-test",
      exact: true,
    }),
  });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 760 });
    let prev;
    for (const action of ["Reset Password", "Show Password"]) {
      await row.getByRole("button", { name: action }).click();
      const dialog = page.locator("dialog[open]");
      assert.equal(
        await dialog.locator("input[name=currentPassword]").count(),
        0,
      );
      await dialog.getByRole("button", { name: action }).click();
      const value = await dialog.locator("code").innerText();
      assert.ok(value.length === 24 && (!prev || prev === value));
      prev = value;
      assert.ok(
        await dialog.evaluate(
          (d) => d.getBoundingClientRect().right <= innerWidth,
        ),
      );
      await dialog.getByText("Copy Password").click();
      await dialog.getByText("Password copied").waitFor();
      assert.ok(
        await page.evaluate(async (v) => {
          const ok = (await navigator.clipboard.readText()) === v;
          await navigator.clipboard.writeText("");
          return ok;
        }, value),
      );
      await dialog.getByText("Hide Password").click();
      await row.locator("input[type=password]").waitFor();
      assert.ok(!(await page.content()).includes(value));
    }
    console.log(width, "reset, reveal, copy, hide passed");
  }
  const closed = page.waitForResponse((r) =>
    r.url().endsWith("/user-visit/close"),
  );
  await page.locator("[data-nav=branches]").click();
  assert.equal((await closed).status(), 200);
  await page.locator("[data-nav=users]").click();
  await gate.waitFor();
  assert.equal(
    (
      await page.request.post(
        origin + "/api/v1/users/" + users.D1 + "/reveal",
        { headers: { "X-SST": "1" }, data: { visit } },
      )
    ).status(),
    403,
  );
  console.log("Page exit revoked visit");
  for (const who of Object.keys(users).filter((w) => w !== "Admin")) {
    const ctx = await browser.newContext();
    const headers = { "X-SST": "1", "Idempotency-Key": crypto.randomUUID() };
    const base = origin + "/api/v1/";
    await login(
      who,
      async (data) =>
        (
          await (
            await ctx.request.post(base + "auth/login", { headers, data })
          ).json()
        ).data,
    );
    const me = (await (await ctx.request.get(base + "me")).json()).data;
    assert.equal(me.canManageCredentials, false);
    const r = await ctx.request.post(base + "users/" + users.D1 + "/reveal", {
      headers,
      data: { currentPassword: pass },
    });
    assert.equal(r.status(), 403, who);
    const list = await ctx.request.get(base + "users");
    if (list.ok())
      assert.ok(!(await list.text()).includes("temporaryAvailable"));
    await ctx.close();
  }
  console.log("Non-admin roles denied", Object.keys(users).length - 1);
} finally {
  await browser.close();
  server.close();
}
