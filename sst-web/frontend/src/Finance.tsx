import React, { useEffect, useState } from "react";
import { formats, types, kinds } from "../../shared/finance.js";
import { report, money } from "../../shared/reports.js";
import "./finance.css";
import { formatDateTime } from "./dateTime.js";
const forms: Record<string, string> = {
  company: "name address? tax? tally",
  period: "name starts ends",
  lock: "period",
  account: "name kind groupname tally category? supplier? tax?",
  centre: "name tally",
  map: "kind tally",
  create:
    "number kind day period branch farm? centre? source? debit credit amount method? invoice? against? narration file?",
  reverse: "number day period note",
  confirm: "note",
  reject: "note",
  clear: "note",
  fail: "note",
  retry: "note",
  reconcile: "note",
};
const captions: Record<string, string> = {
  company: "Company",
  account: "Ledger",
  period: "Financial year",
  centre: "Cost centre",
  map: "Voucher mapping",
  tally: "Exact Tally name",
  groupname: "Account group in Tally",
  against: "Allocate to invoice",
  source: "Operational source",
  day: "Transaction date",
  kind: "Type",
  invoice: "Invoice or payment reference",
  create: "New voucher",
  lock: "Lock financial year",
  note: "Reason or evidence reference",
  retry: "Confirm absent in Tally and release for retry",
  confirm: "Confirm import",
  clear: "Match bank statement",
  masters: "Download masters",
  register: "Rotate connector key",
  revoke: "Revoke connector",
  export: "Download XML",
  queue: "Queue for Tally",
  method: "Payment method",
  tax: "Tax details",
  file: "Invoice • PDF, PNG or JPEG under 1 MB",
};
const label = (s: string) => captions[s] || s[0].toUpperCase() + s.slice(1);
function download(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function Table({ rows }: any) {
  return (
    <section>
      {!rows.length ? (
        <p className="p-6">No entries for this selection.</p>
      ) : (
        <table className="w-full">
          <thead>
            <tr>
              {Object.keys(rows[0]).map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r: any, i: number) => (
              <tr key={i}>
                {Object.keys(rows[0]).map((k) => (
                  <td key={k}>{r[k]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
export default function Finance({ api, u, practice }: any) {
  const [d, set] = useState<any>(),
    [realPage, go] = useState("Summary"),
    [error, warn] = useState(""),
    [realDialog, open] = useState<any>(),
    [busy, wait] = useState(false),
    [filters, filter] = useState<any>({}),
    [format, choose] = useState(formats[0]),
    [ledger, select] = useState(""),
    [refresh, reload] = useState(0),
    [secret, reveal] = useState("");
  const page = practice?.panel || realPage;
  const dialog = practice?.form ? { a: practice.form } : realDialog;
  const can = (p: string) =>
    u.permissions === "*" || u.permissions.split(" ").includes("finance." + p);
  const manager = u.scope === "all" && can("manage");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const next = await api("finance?" + new URLSearchParams(filters));
        if (active) set(next);
      } catch (e: any) {
        if (active) warn(e.message);
      }
    }
    load();
    const t = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [filters, refresh]);
  if (!d) return <p>{error || "Loading books…"}</p>;
  if (d.limit)
    return (
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          filter(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <p>
          More than 1,000 vouchers match. Narrow the period before reporting.
        </p>
        <label>
          From
          <input type="date" name="from" required />
        </label>
        <label>
          Through
          <input type="date" name="to" required />
        </label>
        <button>Apply</button>
        {error}
      </form>
    );
  const { stats, rows, byFarm, byBranch, pending, payments } = report(
    d,
    format,
    ledger,
  );
  const a = dialog?.a;
  const accounts = (id: string) =>
    d.accounts.find((x: any) => x.id === id)?.name;
  const options: any = {
    category: ["Feed", "Medicine", "Transport", "Labour", "Other"],
    branch: d.branches,
    farm: d.farms,
    period: d.periods,
    supplier: d.suppliers,
    centre: d.centres,
    debit: d.accounts,
    credit: d.accounts,
    kind: a === "account" ? kinds : types,
    source: d.sources.map((x: any) => ({
      ...x,
      name: x.name + " · " + x.category + " · " + x.amount,
    })),
    against: d.vouchers
      .filter(
        (x: any) =>
          x.stage === "Approved" && ["Purchase", "Sales"].includes(x.kind),
      )
      .map((x: any) => ({ ...x, name: x.number + " · " + x.invoice })),
  };
  function button(action: string, v?: any) {
    return (
      <button
        key={action}
        data-fin={action}
        type="button"
        onClick={() => {
          warn("");
          open({ a: action, v, key: crypto.randomUUID() });
        }}
      >
        {label(action)}
      </button>
    );
  }
  async function submit(e: any) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    try {
      const b: any = Object.fromEntries(new FormData(e.target));
      if (b.file?.size) {
        if (b.file.size > 1000000) throw Error("Attachment exceeds 1 MB");
        const file = b.file;
        b.file = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } else delete b.file;
      const r = await api(
        "finance/" + a,
        { ...b, id: dialog.v?.id },
        dialog.key,
      );
      if (r.xml)
        download(
          new Blob([r.xml], { type: "application/xml" }),
          "SST-" + (dialog.v?.number || "masters") + ".xml",
        );
      if (r.secret) reveal(r.secret);
      if (r.content)
        download(
          await (await fetch(r.content)).blob(),
          "attachment." + r.content.split("/")[1].split(";")[0],
        );
      open(null);
      warn("");
      reload(refresh + 1);
    } catch (e: any) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const message = error && (
    <p role="alert" className="text-red-700">
      {error}
    </p>
  );
  const vouchers = d.vouchers.filter(
    (v: any) => page !== "Tally Prime" || v.stage === "Approved",
  );
  return (
    <div className="books grid gap-5">
      <div className="flex flex-wrap gap-2 items-center">
        <b className="mr-auto">
          {d.company?.name || "Set up company in Masters"}
        </b>
        {can("create") && button("create")}
        <button
          onClick={() => {
            warn("");
            reload(refresh + 1);
          }}
        >
          Refresh
        </button>
      </div>
      <div className="flex gap-2 flex-wrap">
        {[
          "Summary",
          "Vouchers",
          "Reports",
          "Masters",
          "Tally Prime",
          "Audit",
        ].map((p) => (
          <button
            key={p}
            data-panel={p}
            className={page === p ? "active" : ""}
            onClick={() => {
              go(p);
              warn("");
              reveal("");
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          warn("");
          filter(Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        {["period", "branch", "farm", "from", "to"].map((k) => (
          <label key={k}>
            {label(k)}
            {options[k] ? (
              <select name={k}>
                <option value="">All</option>
                {options[k].map((x: any) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            ) : (
              <input type="date" name={k} />
            )}
          </label>
        ))}
        <button>Apply</button>
      </form>
      {message}
      {page === "Summary" && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {Object.entries(stats).map(([name, value]) => (
              <section key={name} className="p-5">
                <small>{name}</small>
                <div className="text-2xl font-semibold mt-2 tabular-nums">
                  {money(value)}
                </div>
              </section>
            ))}
            <section className="p-5">
              <p>{payments} payments for approval</p>
              <p>{pending} pending Tally</p>
            </section>
          </div>
          <div className="grid lg:grid-cols-2 gap-3">
            {[byBranch, byFarm].map((m, i) => (
              <Table
                key={i}
                rows={[...m].map(([name, v]) => ({
                  [i ? "Farm" : "Branch"]: name,
                  Expenses: money(v),
                }))}
              />
            ))}
          </div>
          <small>
            Income and expenses cover the selected dates. Balances include prior
            postings through the end date. Updated every minute.
          </small>
        </>
      )}
      {page === "Masters" && (
        <>
          {manager && (
            <div className="flex flex-wrap gap-2">
              {[
                ...(!d.company ? ["company"] : []),
                "period",
                "account",
                "centre",
                "map",
                "lock",
              ].map((k) => button(k))}
            </div>
          )}
          <Table
            rows={d.periods.map((x: any) => ({
              Year: x.name,
              From: x.starts,
              Through: x.ends,
              Status: x.locked ? "Locked" : "Open",
            }))}
          />
          <Table
            rows={d.accounts.map((x: any) => ({
              Ledger: x.name,
              Class: x.kind,
              Group: x.groupname,
              Category: x.category,
              Tally: x.tally,
              Tax: x.tax,
            }))}
          />
          <Table
            rows={d.centres.map((x: any) => ({
              Centre: x.name,
              Tally: x.tally,
            }))}
          />
          <Table
            rows={d.types.map((x: any) => ({ Type: x.name, Tally: x.tally }))}
          />
        </>
      )}
      {page === "Reports" && (
        <>
          <div className="flex gap-2 flex-wrap">
            <select
              aria-label="Report"
              value={format}
              onChange={(e) => choose(e.target.value)}
            >
              {formats.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            {format === formats[1] && (
              <select
                aria-label="Ledger"
                value={ledger}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">All ledgers</option>
                {d.accounts.map((x: any) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
            {can("export") && rows.length > 0 && (
              <>
                <button
                  onClick={async () => {
                    try {
                      const write = (await import("write-excel-file/browser"))
                        .default;
                      await write(
                        [
                          Object.keys(rows[0]),
                          ...rows.map((r) =>
                            Object.values(r).map((x) => String(x ?? "")),
                          ),
                        ].map((r) => r.map((value) => ({ value }))),
                      ).toFile(format + ".xlsx");
                    } catch (e: any) {
                      warn(e.message);
                    }
                  }}
                >
                  Excel
                </button>
                <button onClick={() => window.print()}>Print / PDF</button>
              </>
            )}
          </div>
          <div className="statement">
            <h2 className="font-semibold mb-3">
              {format} · {d.company?.name} {filters.from} – {filters.to}
            </h2>
            <Table rows={rows} />
          </div>
        </>
      )}
      {page === "Audit" && (
        <Table
          rows={d.events.map((x: any) => ({
            Date: formatDateTime(x.created),
            Actor: x.actor,
            Number: x.number,
            Event: x.event,
            Details: x.note,
          }))}
        />
      )}
      {page === "Tally Prime" && (
        <section className="p-5 grid gap-3">
          <b>
            {d.company?.tally} ·{" "}
            {d.enabled ? "Connector enabled" : "Manual import only"}
          </b>
          <p>
            Last cloud contact ·{" "}
            {d.connection ? formatDateTime(d.connection) : "No heartbeat"}
          </p>
          <div className="flex flex-wrap gap-2">
            {can("export") && u.scope === "all" && button("masters")}
            {manager && button("register")}
            {manager && button("revoke")}
          </div>
          {secret && (
            <div className="break-all">
              Save this key securely now. {secret}{" "}
              <button onClick={() => reveal("")}>Hide</button>
            </div>
          )}
        </section>
      )}
      {["Vouchers", "Tally Prime"].includes(page) && (
        <Table
          rows={vouchers.map((v: any) => ({
            Number: v.number,
            Date: v.date,
            Type: v.kind,
            Debit: accounts(v.debit),
            Credit: accounts(v.credit),
            Amount: v.value,
            Status: (
              <span className="bg-emerald-50 px-2 rounded">
                {page === "Tally Prime" ? v.sync : v.stage}
              </span>
            ),
            Workflow: (
              <div className="flex gap-1">
                {button("details", v)}
                {v.stage === "Draft" &&
                  u.id === v.maker &&
                  can("create") &&
                  button("submit", v)}
                {v.stage === "Pending Approval" &&
                  u.id !== v.maker &&
                  can("approve") &&
                  ["approve", "reject"].map((k) => button(k, v))}
                {v.stage === "Approved" &&
                  (page === "Tally Prime" ? (
                    <>
                      {can("export") &&
                        v.sync === "Pending Export" &&
                        button("export", v)}
                      {can("export") &&
                        d.enabled &&
                        v.sync === "Pending Export" &&
                        button("queue", v)}
                      {can("reconcile") &&
                        ["Queued", "Exported", "Failed"].includes(v.sync) &&
                        button("confirm", v)}
                      {can("reconcile") &&
                        ["Queued", "Exported"].includes(v.sync) &&
                        button("fail", v)}
                      {can("reconcile") &&
                        can("export") &&
                        v.sync === "Failed" &&
                        button("retry", v)}
                      {can("reconcile") &&
                        ["Import Confirmed", "Synchronized"].includes(v.sync) &&
                        button("reconcile", v)}
                    </>
                  ) : (
                    <>
                      {can("reverse") && !v.reversal && button("reverse", v)}
                      {can("reconcile") &&
                        !v.cleared &&
                        d.accounts.some(
                          (x: any) =>
                            x.kind === "Bank" &&
                            [v.debit, v.credit].includes(x.id),
                        ) &&
                        button("clear", v)}
                    </>
                  ))}
                {v.attached && button("file", v)}
              </div>
            ),
          }))}
        />
      )}
      {dialog && (
        <dialog
          ref={(el) => {
            if (el && !el.open) practice ? el.show() : el.showModal();
          }}
          onCancel={() => open(null)}
        >
          <form onSubmit={submit} className="grid gap-4">
            <h2 className="font-semibold text-xl">
              {label(a)} {dialog.v?.number}
            </h2>
            {dialog.v && (
              <div className="bg-emerald-50 p-4 rounded break-words">
                {dialog.v.date} · {dialog.v.value}
                <br />
                {accounts(dialog.v.debit)} → {accounts(dialog.v.credit)}
                <br />
                {dialog.v.invoice} {dialog.v.narration}
                <br />
                {
                  d.branches.find((x: any) => x.id === dialog.v.branch)?.name
                } ·{" "}
                {d.farms.find((x: any) => x.id === dialog.v.farm)?.name ||
                  "No farm"}{" "}
                ·{" "}
                {d.centres.find((x: any) => x.id === dialog.v.centre)?.name ||
                  "No centre"}
                <br />
                Maker {dialog.v.maker} · {dialog.v.method}
                <br />
                {dialog.v.proof}
              </div>
            )}
            {(forms[a]?.split(" ") || []).map((x) => {
              const k = x.replace("?", "");
              const props = {
                required: x === k,
                name: k,
                defaultValue: filters[k] || "",
              };
              return (
                <label key={k}>
                  {label(k)}
                  {x !== k ? " (optional)" : ""}
                  {options[k] ? (
                    <select
                      {...props}
                      onChange={(e) => {
                        if (k !== "source") return;
                        const s = d.sources.find(
                          (x: any) => x.id === e.target.value,
                        );
                        if (!s) return;
                        const form: any = e.target.form;
                        for (const [key, value] of Object.entries({
                          branch: s.branch,
                          farm: s.farm || "",
                          amount: s.amount.replace(/(\.\d\d)0$/, "$1"),
                          kind: "Purchase",
                          credit:
                            d.accounts.find(
                              (x: any) =>
                                s.supplier && x.supplier === s.supplier,
                            )?.id || "",
                        }))
                          form.elements[key].value = value;
                      }}
                    >
                      <option value="">Choose…</option>
                      {options[k].map((v: any) => (
                        <option key={v.id || v} value={v.id || v}>
                          {v.name || v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      type={
                        k === "file"
                          ? "file"
                          : ["day", "starts", "ends"].includes(k)
                            ? "date"
                            : k === "amount"
                              ? "number"
                              : "text"
                      }
                      step="0.01"
                    />
                  )}
                </label>
              );
            })}
            {message}
            {a !== "details" && (
              <button disabled={busy} type="submit">
                {busy ? "Working…" : "Confirm"}
              </button>
            )}
            <button type="button" onClick={() => open(null)}>
              Close
            </button>
          </form>
        </dialog>
      )}
    </div>
  );
}
