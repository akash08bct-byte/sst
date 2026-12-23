import { randomUUID } from "node:crypto";
import { check, type Q } from "./db.js";
import { token, hash } from "./auth.js";
import { types, kinds } from "../../shared/finance.js";
import { books, sources } from "./books.js";
import { xml } from "./tally.js";
const required = (s: any) => {
  check(
    typeof s === "string" &&
      s.trim() &&
      s.length <= 500 &&
      !/[\x00-\x08\x0b-\x1f]/.test(s),
    "Complete required fields",
  );
  return s.trim();
};
const money = (v: string) => {
  check(/^\d{1,16}(\.\d{1,2})?$/.test(v), "Use up to two decimal places");
  return BigInt(v.replace(".", "").padEnd(v.split(".")[0].length + 2, "0"));
};
export async function finance(
  q: Q,
  u: any,
  a: string,
  b: any,
  get: boolean,
  key?: string,
) {
  const global = u.scope === "all";
  const can = (p: string) =>
    u.permissions === "*" || u.permissions.split(" ").includes("finance." + p);
  check(
    can("view") && (global || (u.scope === "branch" && u.branch)),
    "Finance access denied",
    403,
  );
  const branch = global ? b.branch || null : u.branch;
  check(global || !b.branch || b.branch === u.branch, "Branch denied", 403);
  if (get) {
    check(!a);
    return books(q, branch, b, global);
  }
  const masters = [
    "company",
    "period",
    "account",
    "centre",
    "map",
    "register",
    "revoke",
    "lock",
    "masters",
  ];
  const permission = masters.includes(a)
    ? a === "masters"
      ? "export"
      : "manage"
    : ["approve", "reject"].includes(a)
      ? "approve"
      : ["export", "queue", "retry"].includes(a)
        ? "export"
        : ["clear", "confirm", "fail", "reconcile"].includes(a)
          ? "reconcile"
          : a === "file"
            ? "view"
            : a === "reverse"
              ? "reverse"
              : "create";
  check(
    can(permission) && (!masters.includes(a) || global),
    "Finance permission denied",
    403,
  );
  check(key && key.length >= 16);
  await q("insert into finance_keys values($1,$2)", u.id, key);
  let id = b.id || null,
    out: any = {},
    note = b.note || null;
  const uid = randomUUID();
  if (masters.includes(a)) {
    id = null;
    switch (a) {
      case "company":
        await q(
          "insert into books(name,address,tax,tally) values($1,$2,$3,$4)",
          required(b.name),
          b.address || null,
          b.tax || null,
          required(b.tally),
        );
        break;
      case "period":
        await q(
          "insert into periods(id,name,starts,ends) values($1,$2,$3,$4)",
          uid,
          required(b.name),
          b.starts,
          b.ends,
        );
        break;
      case "lock":
        check(
          (
            await q(
              "update periods set locked=true where id=$1 returning id",
              b.period,
            )
          ).length,
        );
        break;
      case "centre":
        await q(
          "insert into centres values($1,$2,$3)",
          uid,
          required(b.name),
          required(b.tally),
        );
        break;
      case "account":
        if (b.supplier)
          check(
            (
              await q(
                "select id from suppliers where id=$1 and status='Active'",
                b.supplier,
              )
            ).length,
            "Choose an active supplier",
          );
        check(kinds.includes(b.kind));
        await q(
          "insert into accounts values($1,$2,$3,$4,$5,$6,$7,$8)",
          uid,
          required(b.name),
          b.kind,
          required(b.groupname),
          required(b.tally),
          b.supplier || null,
          b.tax || null,
          b.category || null,
        );
        break;
      case "map":
        check(types.includes(b.kind));
        await q(
          "insert into voucher_types values($1,$2) on conflict(name) do update set tally=excluded.tally",
          b.kind,
          required(b.tally),
        );
        break;
      case "masters":
        out.xml = await xml(q);
        break;
      case "register":
        out.secret = token();
        await q(
          "insert into connector(digest) values($1) on conflict(id) do update set digest=excluded.digest,seen=null",
          hash(out.secret),
        );
        break;
      case "revoke":
        await q("delete from connector");
        break;
    }
    note = b.name || b.kind || b.period || null;
  } else if (a === "create") {
    id = uid;
    check(
      (
        await q(
          "select id from branches where id=$1 and status='Active'",
          branch,
        )
      ).length,
      "Choose an active branch",
    );
    check(
      branch &&
        types.includes(b.kind) &&
        money(required(b.amount)) > 0n &&
        b.debit !== b.credit,
      "Choose distinct ledgers and a positive amount",
    );
    check(
      (
        await q(
          "select id from periods where id=$1 and $2::date between starts and ends and not locked and exists(select 1 from books)",
          b.period,
          b.day,
        )
      ).length,
      "Check company, year and date",
    );
    if (b.farm)
      check(
        (
          await q(
            "select id from farms where id=$1 and branch=$2 and status='Active'",
            b.farm,
            branch,
          )
        ).length,
        "Farm outside branch",
      );
    const [d] = await q("select * from accounts where id=$1", b.debit);
    const [c] = await q("select * from accounts where id=$1", b.credit);
    check(d && c);
    const liquid = (x: any) => ["Cash", "Bank"].includes(x.kind);
    if (b.kind === "Payment") check(liquid(c), "Credit cash or bank");
    if (b.kind === "Receipt") check(liquid(d), "Debit cash or bank");
    if (b.kind === "Contra")
      check(liquid(d) && liquid(c), "Choose two cash or bank accounts");
    if (b.kind === "Purchase" || b.kind === "Sales") required(b.invoice);
    if (b.kind === "Opening")
      check(![d.kind, c.kind].some((x) => ["Expense", "Income"].includes(x)));
    if (b.source) {
      const [s] = await q(
        "select * from (" +
          sources +
          ") s where id=$1 and branch=$2 and amount::numeric=$3::numeric",
        b.source,
        branch,
        b.amount,
      );
      check(
        s &&
          (!s.farm || s.farm === b.farm) &&
          (!s.supplier || c.supplier === s.supplier) &&
          b.kind === "Purchase",
        "Check source, amount, branch, farm and supplier ledger",
      );
    }
    if (b.against) await allocation(q, b, branch);
    await q(
      "insert into vouchers(id,number,kind,day,period,branch,farm,centre,debit,credit,amount,method,invoice,narration,source,against,maker) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)",
      id,
      required(b.number),
      b.kind,
      b.day,
      b.period,
      branch,
      b.farm || null,
      b.centre || null,
      b.debit,
      b.credit,
      b.amount,
      b.method || null,
      b.invoice?.trim() || null,
      required(b.narration),
      b.source || null,
      b.against || null,
      u.id,
    );
    if (b.file) {
      check(
        /^data:(image\/(png|jpeg)|application\/pdf);base64,[a-zA-Z0-9+/=]+$/.test(
          b.file,
        ) && b.file.length < 1400000,
        "PDF, PNG or JPEG up to 1 MB",
      );
      const bytes = Buffer.from(b.file.split(",")[1], "base64");
      const signature = b.file.startsWith("data:application/pdf")
        ? "255044462d"
        : b.file.startsWith("data:image/png")
          ? "89504e470d0a1a0a"
          : "ffd8ff";
      check(
        bytes.length <= 1000000 &&
          bytes.subarray(0, 8).toString("hex").startsWith(signature),
        "File type or size mismatch",
      );
      await q("insert into voucher_files values($1,$2)", id, b.file);
    }
  } else {
    const [v] = await q(
      "select *,day::text as date,amount::text as value from vouchers where id=$1 and ($2::text is null or branch=$2) for update",
      id,
      branch,
    );
    check(v, "Voucher unavailable", 404);
    v.amount = v.value;
    if (a === "file") {
      out = (
        await q("select content from voucher_files where voucher=$1", id)
      )[0];
      check(out);
    } else if (a === "reverse") {
      check(
        v.stage === "Approved" && !v.reversal,
        "Only original approved entries may be reversed",
      );
      check(
        (
          await q(
            "select id from periods where id=$1 and $2::date between starts and ends and not locked and $2::date >=$3::date",
            b.period,
            b.day,
            v.date,
          )
        ).length,
        "Select an open period",
      );
      await q(
        "insert into vouchers(id,number,kind,day,period,branch,farm,centre,debit,credit,amount,narration,reversal,maker) select $1,$2,'Journal',$3,$4,branch,farm,centre,credit,debit,amount,$5,id,$6 from vouchers where id=$7",
        uid,
        required(b.number),
        b.day,
        b.period,
        required(note),
        u.id,
        id,
      );
      id = uid;
    } else if (["submit", "approve", "reject"].includes(a)) {
      check(
        (await q("select id from periods where id=$1 and not locked", v.period))
          .length,
        "Period locked",
      );
      if (a === "submit")
        check(
          v.stage === "Draft" && v.maker === u.id,
          "Only the maker can submit",
        );
      else
        check(
          v.stage === "Pending Approval" && v.maker !== u.id,
          "An independent checker must review this voucher",
          403,
        );
      if (a === "reject") required(note);
      if (a === "approve" && v.against) await allocation(q, v, v.branch);
      if (a === "approve" && v.reversal)
        check(
          !(
            await q(
              "select 1 from vouchers p where against=$1 and stage='Approved' and not exists(select 1 from vouchers r where r.reversal=p.id and r.stage='Approved')",
              v.reversal,
            )
          ).length,
          "Reverse allocations first",
        );
      await q(
        "update vouchers set stage=$1,checker=$2,source=case when $1='Rejected' then null else source end,reversal=case when $1='Rejected' then null else reversal end where id=$3",
        a === "submit"
          ? "Pending Approval"
          : a === "approve"
            ? "Approved"
            : "Rejected",
        a === "submit" ? null : u.id,
        id,
      );
    } else {
      check(v.stage === "Approved", "Approve before processing");
      if (a === "clear") {
        check(
          !v.cleared &&
            (
              await q(
                "select id from accounts where kind='Bank' and id in ($1,$2)",
                v.debit,
                v.credit,
              )
            ).length,
        );
        await q(
          "update vouchers set cleared=$1 where id=$2",
          required(note),
          id,
        );
      } else {
        let state = "";
        if (a === "export" || a === "queue") {
          check(v.sync === "Pending Export", "Already processed");
          const payload = await xml(q, v);
          if (a === "export") {
            out.xml = payload;
            state = "Exported";
          } else {
            check(
              process.env.TALLY_ENABLED === "yes",
              "Test company verification required",
            );
            await q(
              "insert into outbox(voucher,xml) values($1,$2)",
              id,
              payload,
            );
            state = "Queued";
          }
        } else {
          required(note);
          if (
            a === "confirm" &&
            ["Exported", "Failed", "Queued"].includes(v.sync)
          )
            state = "Import Confirmed";
          if (a === "fail" && ["Exported", "Queued"].includes(v.sync))
            state = "Failed";
          if (a === "retry" && v.sync === "Failed") {
            check(can("reconcile"), "Reconciliation access required", 403);
            await q("delete from outbox where voucher=$1", id);
            state = "Pending Export";
          }
          if (
            a === "reconcile" &&
            ["Import Confirmed", "Synchronized"].includes(v.sync)
          )
            state = "Reconciled";
          check(state, "Invalid Tally transition");
        }
        await q(
          "update vouchers set sync=$1,proof=$2 where id=$3",
          state,
          note,
          id,
        );
      }
    }
  }
  await q(
    "insert into financial_events(voucher,actor,event,note) values($1,$2,$3,$4)",
    id,
    u.id,
    a,
    note,
  );
  return { ...out, id: id || uid };
}
async function allocation(q: Q, b: any, branch: string) {
  const purchase = ["Payment", "Debit Note"].includes(b.kind);
  check(purchase || ["Receipt", "Credit Note"].includes(b.kind));
  const [invoice] = await q(
    `select v.* from vouchers v where id=$1 and branch=$2 and kind=$3 and stage='Approved' and day<=$4::date and not exists(select 1 from vouchers r where r.reversal=v.id and r.stage='Approved') and amount>= $5::numeric+coalesce((select sum(p.amount) from vouchers p where p.against=v.id and p.stage='Approved' and not exists(select 1 from vouchers r where r.reversal=p.id and r.stage='Approved')),0)`,
    b.against,
    branch,
    purchase ? "Purchase" : "Sales",
    b.day,
    b.amount,
  );
  check(
    invoice &&
      (purchase ? invoice.credit === b.debit : invoice.debit === b.credit),
    "Check invoice, party and remaining outstanding amount",
  );
}
