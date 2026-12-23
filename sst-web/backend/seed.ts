import { tx, local, add, check } from "./src/db.js";
import bcrypt from "bcryptjs";
const pass = process.env.ADMIN_PASSWORD || "";
check(
  pass.length >= 14 && Buffer.byteLength(pass) <= 72,
  "Set ADMIN_PASSWORD to 14–72 bytes",
);
await tx(async (q) => {
  const role = await add(
    q,
    "roles",
    { name: "SST Admin", scope: "all", permissions: "*" },
    "setup",
  );
  const u = await add(
    q,
    "users",
    { employee: "SST001", username: "admin", role: role.id },
    "setup",
  );
  await q(
    "insert into secrets(account,password) values($1,$2)",
    u.id,
    await bcrypt.hash(pass, 12),
  );
  if (local) {
    for (const name of ["Dharapuram", "Madathukulam"])
      await add(
        q,
        "branches",
        {
          code: name.slice(0, 3).toUpperCase(),
          name,
          address: "Tamil Nadu",
          phone: "0000000000",
        },
        u.id,
      );
    await add(
      q,
      "roles",
      {
        name: "Supervisor",
        scope: "assigned",
        permissions:
          "farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume",
      },
      u.id,
    );
    await add(
      q,
      "items",
      {
        kind: "Feed",
        name: "Maize",
        categoryName: "Grain",
        unit: "kg",
        minimum: 50,
      },
      u.id,
    );
  }
});
process.exit();
