import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { add, check, local, tx } from "./src/db.js";
import { password } from "./src/auth.js";
import bcrypt from "bcryptjs";

const finance =
  "finance.view finance.create finance.export expenses.view payments.view exports.view";
const transport =
  "vehicles.view vehicles.create drivers.view trips.view trips.create trips.depart trips.confirm";
const inventory =
  "items.view lots.view orders.view requests.view ledger.view requests.approve requests.reject requests.prepare requests.dispatch lots.inward";
const supervisor =
  "farms.view categories.view items.view activities.view activities.create activities.submit visits.view visits.create requests.view requests.create requests.deliver requests.consume";
const policies: Record<string, [string, string]> = {
  Supervisor: ["assigned", supervisor + " staff.supervisor"],
  "Branch Manager": [
    "branch",
    "branches.view supervisors.manage users.view users.edit",
  ],
  "Regional Commercial Manager": ["branch", "branches.view branches.edit"],
  "PRO Manager": [
    "all",
    finance +
      " finance.manage " +
      transport +
      " " +
      inventory +
      " stock.feed stock.medicine",
  ],
  Accounts: ["branch", finance],
  Transport: ["all", transport + " requests.view transport.dispatches"],
  Feed: ["all", inventory + " stock.feed"],
  Medicine: ["all", inventory + " stock.medicine"],
};
const accounts = [
  ["PRO", "PRO Manager"],
  ["Regional", "Regional Commercial Manager", "DHA"],
  ["DManager", "Branch Manager", "DHA"],
  ["MManager", "Branch Manager", "MAD"],
  ["D1", "Supervisor", "DHA"],
  ["D2", "Supervisor", "DHA"],
  ["M1", "Supervisor", "MAD"],
  ["M2", "Supervisor", "MAD"],
  ["Accounts", "Accounts", "DHA"],
  ["Transport", "Transport"],
  ["Feed", "Feed"],
  ["Medicine", "Medicine"],
];
export async function provision(file?: string) {
  check(
    local && (process.env.TEST_DB || (file && !existsSync(file))),
    "Use an isolated test database or a new private credentials file",
  );
  const secrets = accounts.map(() => randomBytes(15).toString("base64url"));
  const hashes: string[] = [];
  for (const secret of secrets) hashes.push(await password(secret));
  return tx(async (q) => {
    const admins = await q(
      "select u.id,u.username from users u join roles r on r.id=u.role where r.permissions='*' and r.scope='all' and u.status='Active'",
    );
    check(
      admins.length === 1 && admins[0].username === "admin",
      "Expected the existing admin",
    );
    const actor = "local-staff-setup";
    const branches = await q(
      "select id,code,name from branches where status='Active'",
    );
    const roles: Record<string, string> = {};
    for (const [name, [scope, permissions]] of Object.entries(policies)) {
      let [role] = await q("select * from roles where name=$1", name);
      if (role && name === "Supervisor" && role.permissions === supervisor) {
        [role] = await q(
          "update roles set permissions=$1,version=version+1,updated=now() where id=$2 returning *",
          permissions,
          role.id,
        );
        await add(
          q,
          "history",
          {
            resource: "roles",
            reference: role.id,
            action: "Mark supervisor role",
          },
          actor,
        );
      }
      if (!role) {
        role = await add(q, "roles", { name, scope, permissions }, actor);
        await add(
          q,
          "history",
          { resource: "roles", reference: role.id, action: "create" },
          actor,
        );
      }
      check(
        role.scope === scope &&
          role.permissions === permissions &&
          role.status === "Active",
        "Different existing role: " + name,
      );
      roles[name] = role.id;
    }
    const entries = [];
    for (const [i, [username, role, code]] of accounts.entries()) {
      const branch = branches.find((x) => x.code === code);
      check(!code || branch, "Missing branch " + code);
      const employee = "SST" + String(i + 2).padStart(3, "0");
      check(
        !(
          await q(
            "select id from users where lower(username)=lower($1) or employee=$2",
            username,
            employee,
          )
        ).length,
        "Account already exists: " + username,
      );
      const user = await add(
        q,
        "users",
        { employee, username, role: roles[role], branch: branch?.id ?? null },
        actor,
      );
      await q(
        "insert into secrets(account,password,forced) values($1,$2,true)",
        user.id,
        hashes[i],
      );
      await add(
        q,
        "history",
        {
          resource: "users",
          reference: user.id,
          action: "create",
          details: JSON.stringify({ role, branch: code }),
        },
        actor,
      );
      entries.push({
        employee,
        username,
        role,
        branch: branch?.name ?? "Department-wide",
        temporary: secrets[i],
      });
    }
    const verified = await q(
      "select u.username,s.password,s.forced from users u join secrets s on s.account=u.id where u.actor=$1",
      actor,
    );
    for (const entry of entries) {
      const row = verified.find((u) => u.username === entry.username);
      check(
        row?.forced && (await bcrypt.compare(entry.temporary, row.password)),
        "Temporary password verification failed",
      );
    }
    if (file)
      writeFileSync(
        file,
        [
          "SST main application  |  http://localhost:5173",
          "Existing admin (SST001) is unchanged.",
          "Give each person only their own line. Choose a new password on first login. Remove this file after distribution.",
          "",
          "Employee ID\tUsername\tRole\tScope\tTemporary password",
          ...entries.map((row) => Object.values(row).join("\t")),
        ].join("\r\n"),
        { flag: "wx", mode: 0o600 },
      );
    return entries;
  });
}
if (process.argv.includes("--provision-local-staff")) {
  check(!process.env.TEST_DB);
  const created = await provision(".local-backups/staff-logins.txt");
  console.log("Verified new accounts:", created.length);
  process.exit(0);
}
