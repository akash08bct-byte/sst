import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
Object.assign(process.env, {
  TEST_DB: "1",
  NODE_ENV: "test",
  EMBEDDED: "1",
  KEY: randomBytes(32).toString("hex"),
  DOTENV_CONFIG_PATH: "no-settings",
  DATABASE_URL: "disabled",
});
const { default: app } = await import("../../dist/backend/src/api.js");
const { provision } = await import("../../dist/backend/staff.js");
const { tx, add } = await import("../../dist/backend/src/db.js");
test("Main staff profiles and first login", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const { other, feed } = await tx(async (q) => {
    const role = await add(
      q,
      "roles",
      { name: "SST Admin", scope: "all", permissions: "*" },
      "test",
    );
    const admin = await add(
      q,
      "users",
      { employee: "SST001", username: "admin", role: role.id },
      "test",
    );
    const branches = {};
    for (const code of ["DHA", "MAD"])
      branches[code] = await add(
        q,
        "branches",
        { code, name: code, address: "Test", phone: "0" },
        "test",
      );
    const category = await add(q, "categories", { name: "Test" }, "test");
    await add(
      q,
      "farms",
      {
        branch: branches.DHA.id,
        supervisor: admin.id,
        name: "Original",
        owner: "Test",
        phone: "1",
        location: "Test",
        category: category.id,
        capacity: 1,
        registered: "2026-01-01",
      },
      "test",
    );
    const supplier = await add(
      q,
      "suppliers",
      { name: "Fixture", phone: "0" },
      "test",
    );
    const ids = {};
    for (const kind of ["Feed", "Medicine"]) {
      const item = await add(
        q,
        "items",
        { kind, name: kind, categoryName: kind, unit: "units", minimum: 1 },
        "test",
      );
      const lot = await add(
        q,
        "lots",
        {
          branch: branches.DHA.id,
          item: item.id,
          supplier: supplier.id,
          batch: kind,
          cost: 10,
        },
        "test",
      );
      ids[kind] = lot.id;
    }
    return { other: ids.Medicine, feed: ids.Feed };
  });
  const staff = await provision();
  assert.equal(staff.length, 12);
  let token;
  const call = async (path, b, status = 200) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/v1/" + path,
      {
        method: b ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + token,
          "X-Client": "android",
          "X-SST": "1",
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
        },
        body: b ? JSON.stringify(b) : undefined,
      },
    );
    const body = await response.json();
    assert.equal(response.status, status, path + " " + body.error);
    return body.data;
  };
  for (const entry of staff) {
    const username = entry.username;
    token = (
      await call("auth/login", {
        username,
        password: entry.temporary,
        newPassword: randomUUID(),
      })
    ).access;
    const user = await call("me");
    assert.equal(user.username, username);
    const stats = await call("dashboard");
    if (username.endsWith("Manager")) {
      const staff = await call("users");
      assert.deepEqual(staff.map((x) => x.username).sort(), [
        username[0] + "1",
        username[0] + "2",
      ]);
      await call("users/" + staff[0].id + "/edit", {
        phone: "111",
        version: 1,
      });
      await call("users/" + staff[1].id + "/password", { version: 1 }, 403);
      await call("finance", null, 403);
    } else await call("users", null, 403);
    if (entry.role === "Supervisor") assert.deepEqual(await call("farms"), []);
    if (["Feed", "Medicine"].includes(username)) {
      assert.deepEqual(
        (await call("items")).map((i) => i.kind),
        [username],
      );
      assert.equal(stats.lots[0].n, 1);
      assert.equal((await call("lots")).length, 1);
      await call(
        "lots/" + (username === "Feed" ? other : feed) + "/inward",
        { version: 1, quantity: "1" },
        404,
      );
      await call("lots/" + (username === "Feed" ? feed : other) + "/inward", {
        version: 1,
        quantity: "1",
      });
    }
    if (username === "Regional")
      assert.deepEqual(
        (await call("branches")).map((x) => x.code),
        ["DHA"],
      );
    if (["Accounts", "PRO"].includes(username)) await call("finance");
    if (username === "Transport") await call("trips");
  }
});
