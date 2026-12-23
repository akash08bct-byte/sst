// Run on the licensed workstation. No inbound listener.
const {
  SST_URL,
  SST_CONNECTOR_TOKEN,
  TALLY_PORT = "9000",
  TALLY_COMPANY,
} = process.env;
if (
  !SST_URL?.startsWith("https://") ||
  !SST_CONNECTOR_TOKEN ||
  !TALLY_COMPANY ||
  !/^\d{1,5}$/.test(TALLY_PORT)
)
  throw Error("Configure connector");
async function cloud(body) {
  const r = await fetch(new URL("/api/v1/finance/connector", SST_URL), {
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: "Bearer " + SST_CONNECTOR_TOKEN,
      "Content-Type": "application/json",
      "X-SST": "1",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error("Cloud rejected connector");
  return (await r.json()).data;
}
while (true) {
  try {
    const job = await cloud({});
    if (job.claim) {
      let response = "Unknown result. Check Tally before retry.";
      try {
        const company = TALLY_COMPANY.replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;")
          .replaceAll("'", "&apos;");
        if (
          !job.xml.includes(
            "<SVCURRENTCOMPANY>" + company + "</SVCURRENTCOMPANY>",
          )
        )
          throw Error();
        const r = await fetch("http://127.0.0.1:" + TALLY_PORT, {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "text/xml; charset=utf-8" },
          body: job.xml,
          signal: AbortSignal.timeout(30000),
        });
        if (r.ok) response = (await r.text()).slice(0, 7000);
      } catch {
        console.error("Local import uncertain");
      }
      console.log((await cloud({ claim: job.claim, response })).state);
    }
  } catch {
    console.error("Check cloud connection and outstanding claims");
  }
  await new Promise((r) => setTimeout(r, 15000));
}
