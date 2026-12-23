import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { authenticator } from "otplib";
import { report } from "../../shared/reports.js";
process.env.TEST_DB = "1";
process.env.EMBEDDED = "1";
process.env.KEY = randomBytes(32).toString("hex");
const { default: app } = await import("../src/api.js");
const { tx, add } = await import("../src/db.js");
const { password } = await import("../src/auth.js");
test("API lifecycle", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  const credentials = { username: "root", password: randomUUID() };
  await tx(async (q) => {
    const role = await add(
      q,
      "roles",
      { name: "SST Admin", permissions: "*", scope: "all" },
      "setup",
    );
    const u = await add(
      q,
      "users",
      { username: "root", employee: "a", role: role.id },
      "setup",
    );
    await q(
      "insert into secrets(account,password,forced) values($1,$2,false)",
      u.id,
      await password(credentials.password),
    );
  });
  let access = "";
  async function call(path: string, b?: any, status = 200, key = randomUUID()) {
    const r = await fetch(
      "http://127.0.0.1:" + (server.address() as any).port + "/api/v1/" + path,
      {
        method: b ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-SST": "1",
          "X-Client": "android",
          Authorization: "Bearer " + access,
          "Idempotency-Key": key,
        },
        body: JSON.stringify(b),
      },
    );
    const json: any = await r.json();
    assert.equal(r.status, status, path + " " + json.error);
    return json.data;
  }
  await call("farms", undefined, 401);
  const setup = await call("auth/login", credentials);
  access = (
    await call("auth/login", {
      ...credentials,
      setup: setup.setup,
      code: authenticator.generate(setup.secret),
    })
  ).access;
  const supervisor = (await call("me")).id;
  const branch = (
    await call("branches", { name: "D", code: "D", address: "D", phone: "1" })
  ).id;
  const category = (await call("categories", { name: "Test" })).id;
  const sample = await call("categories", { name: "Example" });
  const path = "categories/" + sample.id + "/";
  const edited = await call(path + "edit", { version: 1, name: "Updated" });
  assert.equal(edited.name, "Updated");
  await call(path + "delete", { version: 1 }, 409);
  await call(path + "archive", { version: 2 });
  assert.equal((await call("categories?status=Archived"))[0].id, sample.id);
  assert.equal((await call("categories")).length, 1);
  await call(path + "edit", { version: 3, name: "No" }, 409);
  const unused = await call("categories", { name: "Unused" });
  await call("categories/" + unused.id + "/delete", { version: 1 });
  assert.deepEqual(await call("categories/" + unused.id), []);
  const f = await call("farms", {
    branch,
    supervisor,
    category,
    name: "Farm",
    capacity: "10",
    owner: "A",
    phone: "1",
    location: "A",
    registered: "2026-01-01",
  });
  assert.equal(f.ref, "001");
  for (const day of [1, 2]) {
    const activity = await call("activities", {
      farm: f.id,
      day: "2026-04-0" + day,
      observations: "Routine inspection",
    });
    assert.equal(activity.ref, "ACT-000" + day);
    const submitted = await call("activities/" + activity.id + "/submit", {
      version: 1,
    });
    assert.equal(submitted.ref, activity.ref);
  }
  assert.equal(
    (await tx((q) => q("select activity_reference(10000) as ref")))[0].ref,
    "ACT-10000",
  );
  await call("categories/" + category + "/delete", { version: 1 }, 409);
  const supplier = (await call("suppliers", { name: "S", phone: "1" })).id;
  const fin = (a: string, b: any, status = 200) =>
    call("finance/" + a, b, status);
  await fin("company", { name: "Farm & Co", tally: "Farm & Co" });
  const period = (
    await fin("period", {
      name: "FY",
      starts: "2026-04-01",
      ends: "2027-03-31",
    })
  ).id;
  const account = async (name: string, kind: string) =>
    (
      await fin("account", {
        name,
        kind,
        tally: name,
        groupname: "Test",
        supplier: kind === "Payable" ? supplier : "",
      })
    ).id;
  const debit = await account("Feed", "Expense"),
    credit = await account("Supplier", "Payable"),
    bank = await account("Bank", "Bank");
  const voucher = {
    branch,
    period,
    day: "2026-05-01",
    kind: "Purchase",
    number: "P1",
    amount: "100.21",
    invoice: "I1",
    debit,
    credit,
    narration: "A & B",
  };
  const invoice = (await fin("create", voucher)).id;
  await fin("submit", { id: invoice });
  await fin("approve", { id: invoice }, 403);
  assert.equal((await call("finance")).totals.length, 0);
  const checkerRole = (
    await call("roles", {
      name: "Checker",
      permissions: "finance.view finance.approve",
      scope: "branch",
    })
  ).id;
  const pass = randomUUID();
  await call("users", {
    employee: "C",
    username: "checker",
    role: checkerRole,
    branch,
    password: pass,
  });
  const maker = access;
  const checker = (
    await call("auth/login", {
      username: "checker",
      password: pass,
      newPassword: randomUUID(),
    })
  ).access;
  access = checker;
  await call("finance?branch=other", undefined, 403);
  await fin("approve", { id: invoice });
  access = maker;
  await fin("map", { kind: "Purchase", tally: "Purchase" });
  const xml = (await fin("export", { id: invoice })).xml;
  assert.match(xml, /A &amp; B/);
  assert.match(xml, /<AMOUNT>-100.21<\/AMOUNT>/);
  await fin("export", { id: invoice }, 422);
  const payment = {
    ...voucher,
    number: "B1",
    kind: "Payment",
    debit: credit,
    credit: bank,
    against: invoice,
    amount: "0.12",
  };
  const paid = (await fin("create", payment)).id;
  await fin("submit", { id: paid });
  access = checker;
  await fin("approve", { id: paid });
  access = maker;
  await fin("create", { ...payment, number: "B2", amount: "100.10" }, 422);
  const balances = report(await call("finance"), "Trial Balance");
  assert.equal(balances.stats.Payables, 10009n);
  assert.equal(balances.stats.Bank, -12n);
  assert.equal(balances.stats.Expenses, 10021n);
  assert.equal(
    report(await call("finance?from=2026-05-02"), "Trial Balance").stats
      .Expenses,
    0n,
  );
  assert.equal(
    report(await call("finance?from=2026-05-02"), "Trial Balance").stats
      .Payables,
    10009n,
  );
  await fin("map", { kind: "Payment", tally: "Payment" });
  await fin("queue", { id: paid }, 422);
  const registration = await fin("register", {});
  process.env.TALLY_ENABLED = "yes";
  await fin("queue", { id: paid });
  access = registration.secret;
  const job = await fin("connector", {});
  assert.match(job.xml, /B1/);
  assert.deepEqual(await fin("connector", {}), {});
  assert.equal(
    (
      await fin("connector", {
        claim: job.claim,
        response: "<RESPONSE><CREATED>1</CREATED></RESPONSE>",
      })
    ).state,
    "Failed",
  );
  await fin("connector", { claim: job.claim }, 422);
  process.env.TALLY_ENABLED = "no";
  access = maker;
  await fin("clear", { id: paid, note: "statement line 4" });
  const reversal = (
    await fin("reverse", {
      id: paid,
      number: "RV1",
      note: "Correction",
      day: "2026-05-02",
      period,
    })
  ).id;
  await fin("submit", { id: reversal });
  access = checker;
  await fin("approve", { id: reversal });
  access = maker;
  assert.equal(report(await call("finance"), "Trial Balance").stats.Bank, 0n);
  const item = (
    await call("items", {
      name: "Corn",
      kind: "Feed",
      unit: "kg",
      categoryName: "Grain",
      minimum: "1",
    })
  ).id;
  const l = await call("lots", {
    branch,
    item,
    supplier,
    batch: "B",
    cost: "1",
  });
  const order = await call("orders", {
    branch,
    item,
    supplier,
    quantity: "10",
    amount: "35.25",
  });
  await call("orders/" + order.id + "/receive", { lot: l.id, version: 1 });
  const source = "order:" + order.id;
  assert.ok((await call("finance")).sources.some((s: any) => s.id === source));
  const linked = {
    ...voucher,
    source,
    number: "PO1",
    invoice: "PO1",
    amount: "35.25",
  };
  await fin("create", { ...linked, amount: "35" }, 422);
  const purchase = await fin("create", linked);
  await fin("create", { ...linked, number: "PO2", invoice: "PO2" }, 409);
  await fin("submit", { id: purchase.id });
  access = checker;
  await fin("approve", { id: purchase.id });
  access = maker;
  assert.equal(
    report(await call("finance"), "Profit and Loss").stats.Feed,
    13546n,
  );
  await fin("lock", { period });
  await fin("create", { ...payment, number: "B3" }, 422);
  const key = randomUUID(),
    body = { farm: f.id, item, quantity: "8" };
  let r = await call("requests", body, 200, key);
  assert.equal((await call("requests", body, 200, key)).id, r.id);
  const r2 = await call("requests", body);
  const approve = (x: any, status: number) =>
    call("requests/" + x.id + "/approve", { version: 1 }, status);
  [r] = await Promise.all([approve(r, 200), approve(r2, 422)]);
  for (const [a, n] of [
    ["prepare", ""],
    ["dispatch", "4"],
    ["deliver", "3"],
    ["dispatch", "4"],
    ["deliver", "5"],
    ["return", "2"],
    ["consume", "6"],
  ])
    r = await call("requests/" + r.id + "/" + a, {
      quantity: n,
      version: r.version,
    });
  assert.equal(r.status, "Completed");
  assert.equal((await call("dashboard")).lots[0].n, 1);
  assert.equal(+(await call("lots"))[0].physical, 4);
  assert.equal(
    report(await call("finance"), "Profit and Loss").stats.Feed,
    13546n,
  );
  const role = (
    await call("roles", {
      name: "Supervisor",
      scope: "assigned",
      permissions: "farms.view",
    })
  ).id;
  const proof = { currentPassword: credentials.password };
  const created = await call("users", {
    username: "issued",
    employee: "T1",
    role,
    branch,
    ...proof,
  });
  const url = "users/" + created.id + "/";
  assert.equal(created.temporaryPassword.length, 24);
  const list = await call("users");
  assert.ok(list.find((r: any) => r.id === created.id).temporaryAvailable);
  assert.ok(!JSON.stringify(list).includes(created.temporaryPassword));
  await call(url + "reveal", { currentPassword: "wrong" }, 403);
  assert.equal(
    (await call(url + "reveal", proof)).temporaryPassword,
    created.temporaryPassword,
  );
  const request = { ...proof, version: created.version, generate: true },
    issueKey = randomUUID();
  const replacement = await call(url + "password", request, 200, issueKey);
  assert.ok(
    replacement.temporaryPassword &&
      replacement.temporaryPassword !== created.temporaryPassword,
  );
  assert.equal(
    (await call(url + "password", request, 200, issueKey)).temporaryPassword,
    undefined,
  );
  assert.equal(
    (await call(url + "reveal", proof)).temporaryPassword,
    replacement.temporaryPassword,
  );
  const log = await call("history");
  for (const action of ["password.reveal", "password.reset"])
    assert.ok(
      log.some((r: any) => r.reference === created.id && r.action === action),
    );
  const stored = await tx((q) => q("select result from commands"));
  for (const value of [
    created.temporaryPassword,
    replacement.temporaryPassword,
    credentials.password,
  ])
    assert.ok(!JSON.stringify([log, stored]).includes(value));
  await call(
    "auth/login",
    { username: "issued", password: created.temporaryPassword },
    401,
  );
  const first = { username: "issued", password: replacement.temporaryPassword };
  await call("auth/login", first, 422);
  await call("auth/login", { ...first, newPassword: randomUUID() });
  await call(url + "reveal", proof, 409);
  const p = randomUUID();
  const second = await call("users", {
    username: "second",
    password: p,
    employee: "2",
    branch,
    role,
  });
  const temporary = randomUUID();
  const change = {
    version: second.version,
    currentPassword: credentials.password,
    newPassword: temporary,
    confirmPassword: temporary,
  };
  const changePath = "users/" + second.id + "/password";
  await call(changePath, { ...change, currentPassword: "incorrect" }, 403);
  const changed = await call(changePath, change);
  assert.ok(!JSON.stringify(changed).includes(temporary));
  await call("auth/login", { username: "second", password: p }, 401);
  await call("auth/logout", {});
  await call("me", undefined, 401);
  await call(url + "reveal", proof, 401);
  access = (
    await call("auth/login", {
      username: "second",
      password: temporary,
      newPassword: randomUUID(),
    })
  ).access;
  assert.deepEqual(await call("farms"), []);
  await call(changePath, { version: 2 }, 403);
  await call(url + "reveal", proof, 403);
  await call(url + "password", request, 403);
  await call("expenses", undefined, 403);
  await call("farms/" + f.id + "/edit", { version: 1, name: "Denied" }, 403);
  await call("finance", undefined, 403);
});
