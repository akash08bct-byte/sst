import { XMLParser, XMLValidator } from "fast-xml-parser";
import { hash, token } from "./auth.js";
import { check, type Q } from "./db.js";
const esc = (s: string) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const tag = (k: string, s: string) => "<" + k + ">" + esc(s) + "</" + k + ">";
function envelope(company: string, report: string, records: string[]) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC>' +
    tag("REPORTNAME", report) +
    "<STATICVARIABLES>" +
    tag("SVCURRENTCOMPANY", company) +
    "</STATICVARIABLES></REQUESTDESC><REQUESTDATA>" +
    records
      .map((r) => '<TALLYMESSAGE xmlns:UDF="TallyUDF">' + r + "</TALLYMESSAGE>")
      .join("") +
    "</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>"
  );
}
export async function xml(q: Q, v?: any) {
  const [book] = await q("select * from books");
  check(book, "Set up company first");
  const accounts = await q("select * from accounts");
  const centres = await q("select * from centres");
  if (!v)
    return envelope(book.tally, "All Masters", [
      ...centres.map(
        (c) =>
          '<COSTCENTRE NAME="' +
          esc(c.tally) +
          '" ACTION="Create">' +
          tag("NAME", c.tally) +
          tag("CATEGORY", "Primary Cost Category") +
          "</COSTCENTRE>",
      ),
      ...accounts.map(
        (a) =>
          '<LEDGER NAME="' +
          esc(a.tally) +
          '" ACTION="Create">' +
          tag("NAME", a.tally) +
          tag("PARENT", a.groupname) +
          tag(
            "ISCOSTCENTRESON",
            ["Expense", "Income"].includes(a.kind) && centres.length
              ? "Yes"
              : "No",
          ) +
          "</LEDGER>",
      ),
    ]);
  const [map] = await q(
    "select tally from voucher_types where name=$1",
    v.kind,
  );
  check(map, "Map this voucher type before export");
  const line = (id: string, dr: boolean) => {
    const a = accounts.find((x) => x.id === id),
      amount = (dr ? "-" : "") + v.amount;
    let cost = "";
    if (v.centre && ["Expense", "Income"].includes(a.kind))
      cost =
        "<CATEGORYALLOCATIONS.LIST>" +
        tag("CATEGORY", "Primary Cost Category") +
        "<COSTCENTREALLOCATIONS.LIST>" +
        tag("NAME", centres.find((x) => x.id === v.centre).tally) +
        tag("AMOUNT", amount) +
        "</COSTCENTREALLOCATIONS.LIST></CATEGORYALLOCATIONS.LIST>";
    return (
      "<ALLLEDGERENTRIES.LIST>" +
      tag("LEDGERNAME", a.tally) +
      tag("ISDEEMEDPOSITIVE", dr ? "Yes" : "No") +
      tag("AMOUNT", amount) +
      cost +
      "</ALLLEDGERENTRIES.LIST>"
    );
  };
  return envelope(book.tally, "Vouchers", [
    '<VOUCHER ACTION="Create" VCHTYPE="' +
      esc(map.tally) +
      '" REMOTEID="' +
      esc(v.id) +
      '" OBJVIEW="Accounting Voucher View">' +
      tag("DATE", v.date.replaceAll("-", "")) +
      tag("VOUCHERTYPENAME", map.tally) +
      tag("VOUCHERNUMBER", v.number) +
      tag("REFERENCE", v.invoice || v.number) +
      tag("NARRATION", v.narration + " [SST " + v.id + "]") +
      tag("PERSISTEDVIEW", "Accounting Voucher View") +
      tag("ISINVOICE", "No") +
      line(v.debit, true) +
      line(v.credit, false) +
      "</VOUCHER>",
  ]);
}
export function confirmation(raw: string) {
  check(
    typeof raw === "string" &&
      raw.length < 32000 &&
      !/<!/i.test(raw) &&
      XMLValidator.validate(raw) === true,
    "Invalid Tally response",
  );
  const result = new XMLParser({ processEntities: false }).parse(raw).RESPONSE;
  check(
    result &&
      result.ERRORS === 0 &&
      result.CREATED === 1 &&
      result.ALTERED === 0 &&
      result.IGNORED === 0 &&
      !result.LINEERROR &&
      !result.CANCELLED &&
      !result.DELETED &&
      Number.isSafeInteger(result.LASTVCHID) &&
      result.LASTVCHID > 0,
    "Unconfirmed Tally response",
  );
  return String(result.LASTVCHID);
}
export async function bridge(q: Q, secret: string, b: any) {
  check(
    process.env.TALLY_ENABLED === "yes" && secret && secret.length === 64,
    "Connector disabled",
    403,
  );
  check(
    (
      await q(
        "update connector set seen=now() where digest=$1 returning id",
        hash(secret),
      )
    ).length,
    "Invalid registration",
    403,
  );
  if (b.claim) {
    const [job] = await q(
      "select o.* from outbox o join vouchers v on v.id=o.voucher where o.claim=$1 and v.sync='Queued'",
      hash(b.claim),
    );
    check(job, "Unknown claim");
    let proof: string,
      state = "Synchronized";
    try {
      proof = confirmation(b.response);
      check(
        (
          await q(
            "insert into tally_receipts values($1,$2) on conflict do nothing returning voucher",
            job.voucher,
            proof,
          )
        ).length,
        "Repeated acknowledgement",
      );
    } catch {
      state = "Failed";
      proof = String(b.response || "No response").slice(0, 1500);
    }
    await q(
      "update vouchers set sync=$1,proof=$2 where id=$3",
      state,
      proof,
      job.voucher,
    );
    await q(
      "insert into financial_events(voucher,actor,event,note) values($1,$2,$3,$4)",
      job.voucher,
      "connector",
      state,
      proof,
    );
    return { state };
  }
  const claim = token();
  const [job] = await q(
    "update outbox set claim=$1,claimed=now() where voucher=(select o.voucher from outbox o join vouchers v on v.id=o.voucher where claim is null and sync='Queued' and stage='Approved' order by v.created limit 1) returning xml",
    hash(claim),
  );
  return job ? { claim, xml: job.xml } : {};
}
