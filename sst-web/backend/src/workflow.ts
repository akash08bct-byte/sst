import { add, check, type Q } from "./db.js";
export const qty = (v: any) => {
  check(
    /^\d{1,11}(\.\d{1,3})?$/.test(String(v)) && +v > 0,
    "Enter a positive amount with up to three decimals",
  );
  return Math.round(Number(v) * 1000);
};
export async function move(q: Q, u: string, r: any, a: string, b: any) {
  let remaining = qty(
    a === "cancel" ? r.approved || 1 : b.quantity || r.quantity,
  );
  const n = remaining / 1000;
  const { status: s, id } = r;
  const permitted: Record<string, string[]> = {
    approve: ["Pending"],
    prepare: ["Approved"],
    dispatch: ["Prepared", "Shipping"],
    deliver: ["Shipping", "Dispatched"],
    consume: ["Completed", "Shipping", "Dispatched"],
    return: ["Completed", "Shipping", "Dispatched"],
    reject: ["Pending"],
    cancel: ["Pending", "Approved", "Prepared"],
  };
  check(permitted[a]?.includes(s), "Action unavailable at this stage");
  if (a === "approve")
    check(
      n <= +r.quantity && (n === +r.quantity || b.reason),
      "Explain partial approval",
    );
  if (a === "reject") check(b.reason, "Reason required");
  let next: any = {
    approve: "Approved",
    prepare: "Prepared",
    reject: "Rejected",
    cancel: "Cancelled",
  };
  if (a === "reject" || a === "prepare" || (a === "cancel" && s === "Pending"))
    return next[a];
  const rows = await q(
    `select l.*,x.held,x.transit,x.balance from lots l join farms f on f.branch=l.branch left join allocations x on x.lot=l.id and x.request=$1 where f.id=$2 and l.item=$3 order by l.expiry nulls last,l.id`,
    id,
    r.farm,
    r.item,
  );
  for (const l of rows) {
    if (!remaining) break;
    if (
      ["approve", "dispatch", "consume"].includes(a) &&
      l.expiry &&
      l.expiry <= new Date().toISOString().slice(0, 10)
    )
      continue;
    let available =
      a === "approve"
        ? l.physical - l.reserved
        : a === "dispatch" || a === "cancel"
          ? l.held
          : a === "deliver"
            ? l.transit
            : l.balance;
    const units = Math.min(remaining, Math.round(available * 1000));
    if (!units) continue;
    remaining -= units;
    const v = units / 1000;
    if (a === "approve")
      await q(
        "insert into allocations(request,lot,held) values($1,$2,$3)",
        id,
        l.id,
        v,
      );
    else
      await q(
        "update allocations set " +
          (
            {
              dispatch: "held=held-$3,transit=transit+$3",
              deliver: "transit=transit-$3,balance=balance+$3",
              cancel: "held=held-$3",
              consume: "balance=balance-$3",
              return: "balance=balance-$3",
            } as any
          )[a] +
          " where request=$1 and lot=$2",
        id,
        l.id,
        v,
      );
    await q(
      "update lots set reserved=reserved+$2,physical=physical+$3,version=version+1 where id=$1",
      l.id,
      a === "approve" ? v : ["dispatch", "cancel"].includes(a) ? -v : 0,
      a === "dispatch" ? -v : a === "return" ? v : 0,
    );
    await add(
      q,
      "ledger",
      { lot: l.id, request: id, farm: r.farm, movement: a, quantity: v },
      u,
    );
  }
  check(!remaining, "Insufficient eligible stock or quantity");
  const col: any = {
    approve: "approved",
    dispatch: "sent",
    deliver: "received",
    return: "returned",
    consume: "used",
  };
  if (col[a])
    r = (
      await q(
        "update requests set " +
          col[a] +
          "=" +
          col[a] +
          "+$2 where id=$1 returning *",
        id,
        n,
      )
    )[0];
  return (
    next[a] ||
    (+r.received === +r.approved
      ? "Completed"
      : +r.sent === +r.approved
        ? "Dispatched"
        : "Shipping")
  );
}
