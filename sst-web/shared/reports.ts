import { formats } from "./finance.js";
export function cents(s: string) {
  const [whole, frac = ""] = String(s).replace("-", "").split(".");
  return (
    BigInt(whole + frac.padEnd(2, "0")) * (String(s).startsWith("-") ? -1n : 1n)
  );
}
export function money(n: bigint) {
  const v = n < 0n ? -n : n;
  return (
    (n < 0n ? "-" : "") +
    (v / 100n).toString() +
    "." +
    String(v % 100n).padStart(2, "0")
  );
}
export function report(d: any, name: string, ledger = "") {
  const index = formats.indexOf(name);
  const account = (id: string) => d.accounts.find((x: any) => x.id === id);
  const title = (table: string, id: string) =>
    d[table].find((x: any) => x.id === id)?.name || "Unallocated";
  const posted = d.vouchers.filter((v: any) => v.stage === "Approved");
  const rows: any[] = [];
  const stats: Record<string, bigint> = {
    Income: 0n,
    Expenses: 0n,
    Cash: 0n,
    Bank: 0n,
    Receivables: 0n,
    Payables: 0n,
    Feed: 0n,
    Medicine: 0n,
    Transport: 0n,
  };
  const byBranch = new Map<string, bigint>(),
    byFarm = new Map<string, bigint>(),
    byCentre = new Map<string, bigint>();
  let result = 0n,
    retained = 0n;
  for (const t of d.totals) {
    const a = account(t.account),
      m = cents(t.movement),
      b = cents(t.balance);
    const pnl = ["Income", "Expense"].includes(a.kind);
    if (pnl) {
      result -= m;
      retained -= b;
      stats[a.kind === "Income" ? "Income" : "Expenses"] +=
        a.kind === "Income" ? -m : m;
    }
    if (["Cash", "Bank"].includes(a.kind)) stats[a.kind] += b;
    if (a.kind === "Payable") stats.Payables -= b;
    if (a.kind === "Receivable") stats.Receivables += b;
    if (
      index === 10 ||
      (index === 11 && pnl) ||
      (index === 12 && !pnl) ||
      (index === 8 && a.kind === "Receivable") ||
      (index === 9 && a.kind === "Payable")
    ) {
      const value = index === 11 ? m : b;
      rows.push({
        Ledger: a.name,
        Group: a.kind,
        Debit: money(value > 0 ? value : 0n),
        Credit: money(value < 0 ? -value : 0n),
      });
    }
  }
  if (index === 12)
    rows.push({
      Ledger: "Cumulative earnings",
      Group: "Equity",
      Debit: money(retained < 0 ? -retained : 0n),
      Credit: money(retained > 0 ? retained : 0n),
    });
  if (index === 11)
    rows.push({
      Ledger: "Net " + (result >= 0 ? "profit" : "loss"),
      Group: "Result",
      Debit: money(result > 0 ? result : 0n),
      Credit: money(result < 0 ? -result : 0n),
    });
  for (const v of posted) {
    const info = {
      Date: v.date,
      Number: v.number,
      Type: v.kind,
      Reference: v.invoice || "",
      Branch: title("branches", v.branch),
      Farm: title("farms", v.farm),
    };
    for (const side of ["debit", "credit"]) {
      const a = account(v[side]),
        amount = cents(v.value) * (side === "debit" ? 1n : -1n);
      if (a.kind === "Expense") {
        const key = ["Feed", "Medicine", "Transport"].find(
          (k) => k === (a.category || a.name),
        );
        if (key) stats[key] += amount;
        for (const [map, label] of [
          [byBranch, info.Branch],
          [byFarm, info.Farm],
          [byCentre, title("centres", v.centre)],
        ] as const)
          map.set(label, (map.get(label) || 0n) + amount);
      }
      if (
        (index === 1 && (!ledger || a.id === ledger)) ||
        (index === 2 && a.kind === "Cash") ||
        (index === 3 && a.kind === "Bank")
      )
        rows.push({
          ...info,
          Ledger: a.name,
          Debit: side === "debit" ? v.value : "",
          Credit: side === "credit" ? v.value : "",
          Cleared: v.cleared || "",
          Narration: v.narration,
        });
    }
    if (
      !index ||
      (index >= 4 && index <= 7 && name.startsWith(v.kind)) ||
      index === 16
    )
      rows.push({
        ...info,
        Debit: account(v.debit).name,
        Credit: account(v.credit).name,
        Amount: v.value,
        Narration: v.narration,
        ...(index === 16 ? { Status: v.sync, Evidence: v.proof || "" } : {}),
      });
  }
  if (index >= 13 && index <= 15)
    for (const [name, value] of [byFarm, byBranch, byCentre][index - 13])
      rows.push({ Name: name, Expense: money(value) });
  return {
    rows,
    stats,
    byBranch,
    byFarm,
    pending: posted.filter(
      (v: any) =>
        !["Import Confirmed", "Synchronized", "Reconciled"].includes(v.sync),
    ).length,
    payments: d.vouchers.filter(
      (v: any) => v.kind === "Payment" && v.stage === "Pending Approval",
    ).length,
  };
}
