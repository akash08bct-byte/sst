import { validPermissions } from "../../shared/permissions.js";
import { unlock, validateVisit } from "./userVisit.js";
import {
  Issuance,
  available,
  privileged,
  verify,
  reveal,
  audit,
  forget,
} from "./temporary.js";
import { contract } from "./contract.js";
import { finance } from "./finance.js";
import { bridge } from "./tally.js";
import express from "express";

import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import {
  fields,
  actions,
  numbers,
  editable,
  management,
  manageable,
  links,
} from "../../shared/catalog.js";
import { auth, password, hash, token } from "./auth.js";
import { tx, check, add, type Q } from "./db.js";
import { move, qty } from "./workflow.js";
const app = express();
app.set("trust proxy", "loopback");
app.use(
  "/api/v1/users",
  rateLimit({
    limit: 20,
    windowMs: 60000,
    skip: (req) =>
      req.method !== "POST" ||
      (req.path !== "/" &&
        !/^\/[^/]*\/(password|reveal|reset)(\/|$)/.test(req.path)),
  }),
);
app.use("/api/v1/finance/create", express.json({ limit: "1500kb" }));
app.use(
  helmet(),
  express.json({ limit: "32kb" }),
  rateLimit({ limit: 300, windowMs: 60000 }),
);
app.use("/api/v1/user-visit/unlock", rateLimit({ limit: 10, windowMs: 60000 }));
app.use("/api/v1/auth", rateLimit({ limit: 20, windowMs: 60000 }));
export function allowed(u: any, t: string, a: string) {
  if (t === "users" && u.permissions !== "*") {
    const grants = u.permissions.split(" ");
    return (
      u.scope === "branch" &&
      !!u.branch &&
      grants.includes("supervisors.manage") &&
      ["view", "edit"].includes(a) &&
      grants.includes("users." + a)
    );
  }
  return (
    u.permissions === "*" ||
    (!["roles", "users", "settings", "history"].includes(t) &&
      u.permissions.split(" ").includes(t + "." + a))
  );
}
function geography(u: any, t: string): string {
  if (
    t === "requests" &&
    u.scope === "all" &&
    u.permissions.split(" ").includes("transport.dispatches")
  )
    return "status in ('Prepared','Shipping','Dispatched','Completed')";
  if (u.scope === "all") return "true";
  if (t === "users")
    return "branch=$1 and role in (select id from roles where status='Active' and scope='assigned' and 'staff.supervisor'=any(string_to_array(permissions,' ')))";
  const assigned = u.scope === "assigned";
  const farms =
    "select id from farms where " + (assigned ? "supervisor=$1" : "branch=$1");
  if (t === "farms") return "id in (" + farms + ")";
  if (
    ["activities", "requests", "visits", "ledger"].includes(t) ||
    (assigned && t === "expenses")
  )
    return "farm in (" + farms + ")";
  if (t === "trips")
    return "request in (select id from requests where farm in (" + farms + "))";
  if (["payments", "exports"].includes(t))
    return (
      "expense in (select id from expenses where " + scope(u, "expenses") + ")"
    );
  if (["items", "categories"].includes(t)) return "true";
  if (assigned) return "false";
  if (t === "branches") return "id=$1";
  return fields[t].includes("branch") ? "branch=$1" : "false";
}
function itemRestriction(u: any) {
  const grants = u.permissions.split(" ");
  const feed = grants.includes("stock.feed"),
    medicine = grants.includes("stock.medicine");
  if (feed === medicine) return null;
  return feed ? "Feed" : "Medicine";
}
export function scope(u: any, t: string): string {
  const base = geography(u, t);
  const kind = itemRestriction(u);
  if (!kind) return base;
  const match = kind === "Feed" ? "kind='Feed'" : "kind='Medicine'";
  const item = "item in (select id from items where " + match + ")";
  const limited =
    t === "items"
      ? match
      : ["lots", "orders", "requests"].includes(t)
        ? item
        : t === "ledger"
          ? "lot in (select id from lots where " + item + ")"
          : null;
  return limited ? "(" + base + ") and " + limited : base;
}
async function records(q: Q, u: any, t: string, id?: string, params: any = {}) {
  const args: any[] = [];
  let where = scope(u, t);
  where += " and status <> 'Deleted'";
  if (!id && !params.status) where += " and status <> 'Archived'";
  if (where.includes("$1")) args.push(u.scope === "assigned" ? u.id : u.branch);
  function filter(k: string, v: any) {
    args.push(v);
    where += " and " + k + " $" + args.length;
  }
  if (id) filter("id=", id);
  if (params.from) filter("created>=", params.from);
  if (params.to) filter("created<", params.to + "T23:59:59.999Z");
  for (const k of [
    "branch",
    "farm",
    "status",
    "supervisor",
    "item",
    "vehicle",
    "driver",
  ])
    if (params[k] && (fields[t].includes(k) || k === "status"))
      filter(k + "=", params[k]);
  const dispatchList =
    t === "requests" &&
    u.permissions.split(" ").includes("transport.dispatches");
  if (params.search)
    filter(
      t === "users"
        ? "concat_ws(' ',z.ref,z.status,z.employee,z.username,z.phone,(select name from roles where id=z.role),(select name from branches where id=z.branch)) ilike"
        : dispatchList
          ? "ref ilike"
          : "cast(z as text) ilike",
      "%" + params.search + "%",
    );
  return q(
    (dispatchList
      ? "select id,ref,status,version,quantity,sent,received from "
      : "select * from ") +
      t +
      " z where " +
      where +
      " order by created desc,id limit 100 offset " +
      Math.max(0, Math.floor(Number(params.page || 0) * 100)),
    ...args,
  );
}
async function write(
  q: Q,
  u: any,
  t: string,
  id: string,
  a: string,
  b: any,
  issuance: Issuance,
) {
  let result,
    reason = b.reason;
  if (!id) {
    check(!["history", "ledger", "exports"].includes(t));
    const data: any = {};
    for (const x of fields[t].split(" ")) {
      const k = x.replace("?", ""),
        v = b[k];
      if (x.endsWith("?") && !v) continue;
      check(
        typeof v === "string" && v.trim() && v.length <= 2000,
        "Check " + k,
      );
      if (numbers.includes(k)) qty(v);
      data[k] = v.trim();
    }
    for (const [key, value] of Object.entries(data)) {
      const parent = links[key];
      if (parent)
        check(
          (
            await q(
              "select id from " +
                parent +
                " where id=$1 and status not in ('Archived','Deleted','Inactive')",
              value,
            )
          ).length,
          "Choose an available " + key,
        );
    }
    if (data.farm) {
      const [f] = await records(q, u, "farms", data.farm);
      check(
        f?.status === "Active" && (!data.branch || data.branch === f.branch),
        "Check farm assignment",
        403,
      );
    }
    const kind = itemRestriction(u);
    if (kind && t === "items")
      check(data.kind === kind, "Outside assigned department", 403);
    if (kind && data.item)
      check(
        (await records(q, u, "items", data.item)).length,
        "Outside assigned department",
        403,
      );
    if (data.branch)
      check(
        (await records(q, u, "branches", data.branch))[0]?.status === "Active",
        "Check branch",
        403,
      );
    if (t === "items")
      check(
        ["Feed", "Medicine"].includes(data.kind),
        "Choose Feed or Medicine",
      );
    if (
      t === "lots" &&
      (await q("select kind from items where id=$1", data.item))[0]?.kind ===
        "Medicine"
    )
      check(
        data.expiry > data.manufactured &&
          /^\d{4}-\d\d-\d\d$/.test(data.expiry),
        "Check dates",
      );
    if (t === "roles") {
      check(["assigned", "branch", "all"].includes(data.scope));
      check(
        validPermissions(data.permissions, data.scope),
        "Choose valid page permissions for this scope",
      );
    }
    if (t === "payments") {
      check(
        (await records(q, u, "expenses", data.expense)).length,
        "Expense unavailable",
        403,
      );
      check(
        (
          await q(
            "update expenses set paid=paid+$1,version=version+1 where id=$2 and status='Approved' returning id",
            data.amount,
            data.expense,
          )
        ).length,
        "Approve expense first",
      );
    }
    if (t === "trips")
      check(
        ["Prepared", "Shipping"].includes(
          (await records(q, u, "requests", data.request))[0]?.status,
        ),
      );
    let ref;
    if (t === "farms") {
      const [branch] = await q(
        "select code from branches where id=$1",
        data.branch,
      );
      const prefix =
        (
          await q(
            "select value from settings where name='numbering' and status='Active'",
          )
        )[0]?.value === "branch"
          ? branch.code + "-"
          : "";
      const n =
        Number(
          (
            await q(
              "select count(*)::int n from farms where left(ref,length($1))=$1",
              prefix,
            )
          )[0].n,
        ) + 1;
      check(n <= 999);
      ref = prefix + String(n).padStart(3, "0");
    }
    result = await add(
      q,
      t,
      data,
      u.id,
      ["orders", "trips", "requests", "expenses"].includes(t)
        ? "Pending"
        : t === "activities"
          ? "Draft"
          : "Active",
      ref,
    );
    if (t === "users")
      await q(
        "insert into secrets(account,password) values($1,$2)",
        result.id,
        b.password === undefined
          ? await issuance.generate(q, u, result.id)
          : await password(b.password),
      );
  } else {
    const [r] = await records(q, u, t, id);
    check(r, "Unavailable", 404);
    check(r.version === b.version, "Reload this record", 409);
    let state = r.status;
    check(state !== "Archived", "Archived records are read-only", 409);
    if (management.includes(a)) {
      if (t === "roles") {
        check(
          r.permissions !== "*" && r.id !== u.role,
          "Administrator access is protected",
          403,
        );
        if (a === "edit" && b.permissions !== undefined) {
          check(
            typeof b.permissions === "string" &&
              validPermissions(b.permissions, r.scope, r.permissions),
            "Choose valid page permissions for this scope",
          );
          const describe = (text: string) =>
            text
              .split(" ")
              .map((key) => key.replace(".", " ? "))
              .join(", ");
          reason =
            "Previous permissions: " +
            describe(r.permissions) +
            " / Updated permissions: " +
            describe(b.permissions);
        }
      }
      check(manageable(t, state), "This record is protected", 409);
      if (t === "users") check(id !== u.id, "Use another administrator", 403);
      if (a === "edit") {
        const values: any[] = [id];
        const assignments: string[] = [];
        for (const field of editable[t].split(" ")) {
          const key = field.replace("?", "");
          if (!Object.hasOwn(b, key)) continue;
          const value = b[key];
          check(
            typeof value === "string" &&
              value.length <= 2000 &&
              (field.endsWith("?") || value.trim()),
            "Check " + key,
          );
          if (numbers.includes(key)) qty(value);
          values.push(value.trim() || null);
          assignments.push('"' + key + '"=$' + values.length);
        }
        check(assignments.length, "Enter the fields to edit");
        await q(
          "update " + t + " set " + assignments.join(",") + " where id=$1",
          ...values,
        );
      } else {
        if (a === "delete" || t === "roles" || t === "users") {
          const refs: string[] = [];
          for (const [key, parent] of Object.entries(links)) {
            if (parent !== t) continue;
            for (const [table, keys] of Object.entries(fields)) {
              if (keys.replaceAll("?", "").split(" ").includes(key))
                refs.push(
                  "select 1 from " +
                    table +
                    ' where "' +
                    key +
                    "\"=$1 and status<>'Deleted'",
                );
            }
          }
          if (t === "suppliers")
            refs.push("select 1 from accounts where supplier=$1");
          if (t === "branches" || t === "farms")
            refs.push(
              "select 1 from vouchers where " +
                (t === "branches" ? "branch" : "farm") +
                "=$1",
            );
          if (t === "users")
            refs.push("select 1 from vouchers where maker=$1 or checker=$1");
          if (refs.length)
            check(
              !(await q(refs.join(" union all ") + " limit 1", id)).length,
              "This record is linked to other records and must be retained.",
              409,
            );
        }
        if (t === "users")
          await q('delete from "Session" where account=$1', id);
        state = a === "delete" ? "Deleted" : "Archived";
      }
    } else if (t === "requests") {
      if (u.scope === "assigned" && (a === "approve" || a === "reject"))
        check(r.actor !== u.id, "Independent review required", 403);
      state = await move(q, u.id, r, a, b);
    } else if (t === "lots" || t === "orders") {
      const lot = t === "lots" ? id : b.lot,
        n = t === "orders" ? r.quantity : b.quantity;
      qty(n);
      if (t === "orders") {
        check(state === "Pending");
        check(
          (
            await q(
              "select id from lots where id=$1 and branch=$2 and item=$3 and supplier=$4",
              lot,
              r.branch,
              r.item,
              r.supplier,
            )
          ).length,
        );
        state = "Received";
      }
      await q(
        "update lots set physical=physical+$2 where id=$1",
        lot,
        a === "damage" ? "-" + n : n,
      );
      await add(q, "ledger", { lot, movement: a, quantity: n }, u.id);
    } else if (t === "users" && a === "password") {
      const generate = b.generate === true;
      if (generate)
        check(
          id !== u.id && state === "Active",
          "Choose another active account",
        );
      else
        check(
          typeof b.newPassword === "string" &&
            b.newPassword === b.confirmPassword &&
            b.newPassword !== b.currentPassword,
          "Choose a different password and confirm it",
        );
      const digest = generate
        ? await issuance.generate(q, u, id)
        : await password(b.newPassword);
      if (id !== u.id) await audit(q, u.id, id, "password.reset");

      check(
        (
          await q(
            "update secrets set password=$1,forced=$2,reset=null,deadline=null where account=$3 returning account",
            digest,
            id !== u.id,
            id,
          )
        ).length,
        "Account unavailable",
      );
      await q('delete from "Session" where account=$1', id);
      reason = undefined;
    } else if (t === "users") {
      check(id !== u.id, "Use another administrator");
      await q('delete from "Session" where account=$1', id);
      if (a === "reset") {
        const key = token();
        await q(
          "update secrets set reset=$1,deadline=now()+interval '15 minutes' where account=$2",
          hash(key),
          id,
        );
        await audit(q, u.id, id, "password.recoveryToken");
        return { token: key };
      }
      state = a === "disable" ? "Inactive" : "Active";
    } else if (a === "export") {
      check(state === "Approved");
      const [m] = await q(
        "select * from mappings where name=$1 and status='Active'",
        r.categoryName,
      );
      check(m, "Configure category mapping");
      await add(
        q,
        "exports",
        {
          expense: id,
          reference: JSON.stringify({
            ledger: m.ledger,
            voucher: m.voucher,
            invoice: r.invoice,
            amount: r.amount,
            supplier: r.supplier,
          }),
        },
        u.id,
        "Review",
      );
    } else {
      const [before, after] = (
        {
          approve: ["Pending", "Approved"],
          reject: ["Pending", "Rejected"],
          reverse: ["Approved", "Reversed"],
          submit: ["Draft", "Final"],
          depart: ["Pending", "Moving"],
          confirm: ["Moving", "Delivered"],
          reconcile: ["Review", "Reconciled"],
          fail: ["Review", "Failed"],
          retry: ["Failed", "Review"],
        } as any
      )[a];
      check(state === before && !(a === "reverse" && +r.paid));
      state = after;
    }
    result = (
      await q(
        "update " +
          t +
          " set status=$1,version=version+1,updated=now() where id=$2 returning *",
        state,
        id,
      )
    )[0];
  }
  await add(
    q,
    "history",
    {
      resource: t,
      reference: result.id,
      action: a,
      details: JSON.stringify(
        a === "password"
          ? { status: "Password changed" }
          : {
              reason,
              quantity: b.quantity,
              status: result.status,
            },
      ),
    },
    u.id,
  );
  return result;
}
app.get("/api/v1/openapi.json", (_, res) => res.json(contract));
app.use("/api/v1", async (req, res) => {
  try {
    const [, t, id, a = "create"] = req.path.split("/"),
      b = req.body || {},
      get = req.method === "GET";
    check(get || req.method === "POST");
    if (!get)
      check(
        req.get("X-SST") === "1" &&
          (!req.get("Origin") || req.get("Origin") === process.env.ORIGIN),
        "Origin denied",
        403,
      );
    let invalidate = false;
    const issuance = new Issuance();
    const data = await tx(async (q) => {
      if (t === "auth") {
        check(!get && ["login", "logout", "recover", "refresh"].includes(id));
        return auth(q, id, b, req, res);
      }
      if (t === "finance" && id === "connector" && !get)
        return bridge(
          q,
          req.get("Authorization")?.replace(/^Bearer /, "") || "",
          b,
        );
      const u = await auth(q, "", b, req, res);
      if (t === "user-visit" && !get) {
        if (id === "unlock") {
          await verify(q, u, b);
          return unlock(res.locals.session);
        }
        check(id === "close");
        validateVisit(res.locals.session, b.visit, true);
        return {};
      }
      if (t === "finance")
        return finance(
          q,
          u,
          id,
          get ? req.query : b,
          get,
          req.get("Idempotency-Key"),
        );
      if (t === "me")
        return { ...u, canManageCredentials: await privileged(q, u) };
      if (t === "tutorial") {
        check(!get && !id);
        if (b.state === "begin") {
          const fresh = await q(
            "insert into tutorial_progress(account,state) values($1,'started') on conflict do nothing returning state",
            u.id,
          );
          const [row] = await q(
            "select state,checkpoint from tutorial_progress where account=$1",
            u.id,
          );
          return { ...row, first: !!fresh.length };
        }
        check(["started", "skipped", "completed"].includes(b.state));
        check(
          b.state !== "started" ||
            (typeof b.checkpoint === "string" && b.checkpoint.length <= 160),
        );
        await q(
          "update tutorial_progress set state=case when state='completed' then state else $2 end,checkpoint=$3,updated=now() where account=$1",
          u.id,
          b.state,
          b.state === "started" ? b.checkpoint : null,
        );
        return { saved: true };
      }
      if (t === "dashboard" && get) {
        const stats: any = {};
        for (const name of Object.keys(fields)) {
          if (!allowed(u, name, "view")) continue;
          const where =
            scope(u, name) + " and status not in ('Deleted','Archived')";
          const args = where.includes("$1")
            ? [u.scope === "assigned" ? u.id : u.branch]
            : [];
          const metrics =
            name === "lots"
              ? ",sum(physical-reserved)::text available,count(*) filter(where physical-reserved <= (select minimum from items where id=lots.item))::int low,count(*) filter(where expiry <= (current_date+30)::text)::int expiring"
              : name === "expenses"
                ? ",sum(amount-paid)::text outstanding"
                : "";
          stats[name] = await q(
            "select status,count(*)::int n" +
              metrics +
              " from " +
              name +
              " where " +
              where +
              " group by status",
            ...args,
          );
        }
        return stats;
      }
      check(Object.hasOwn(fields, t), "Unknown resource", 404);
      check(allowed(u, t, get ? "view" : a), "Permission denied", 403);
      if (get) {
        const rows = await records(q, u, t, id, req.query);
        if (t === "users" && rows.length && (await privileged(q, u))) {
          const secrets = await q(
            "select account,password,forced from secrets where account in (" +
              rows.map((_, i) => "$" + (i + 1)).join(",") +
              ")",
            ...rows.map((r) => r.id),
          );
          for (const row of rows) {
            const secret = secrets.find((s) => s.account === row.id);
            row.temporaryAvailable = !!(
              secret && available({ ...secret, status: row.status })
            );
          }
        }
        return rows;
      }
      if (t === "roles")
        check(await privileged(q, u), "SST Admin required", 403);
      if (t === "users") {
        if (b.visit !== undefined) {
          check(await privileged(q, u), "SST Admin required", 403);
          validateVisit(res.locals.session, b.visit);
        } else if (
          (!id && b.password === undefined) ||
          a === "password" ||
          a === "reset" ||
          a === "reveal"
        )
          await verify(q, u, b);
        if (id && a === "reveal") return reveal(q, u, id);
      }
      check(
        !id ||
          actions[t]?.includes(a) ||
          (editable[t] && management.includes(a)),
      );
      const key = req.get("Idempotency-Key");
      check(key && key.length >= 16, "Missing Idempotency-Key");
      const [prior] = await q(
        "select result from commands where actor=$1 and key=$2",
        u.id,
        key,
      );
      if (prior) return prior.result;
      invalidate =
        t === "users" &&
        !!id &&
        ["password", "disable", "archive", "delete"].includes(a);
      const output = await write(q, u, t, id, a, b, issuance);
      await q(
        "insert into commands values($1,$2,$3)",
        u.id,
        key,
        JSON.stringify(output.token ? {} : output),
      );
      return output;
    });
    if (invalidate) forget(id);
    res.set("Cache-Control", "no-store").json({ data: issuance.publish(data) });
  } catch (e: any) {
    res.status(e.http || 409).json({
      error: e.http
        ? e.message
        : "Check for duplicate values, invalid references or insufficient balance",
    });
  }
});
export default app;
if (!process.env.TEST_DB)
  app.listen(3000, "127.0.0.1", () => console.log("SST API ready"));
