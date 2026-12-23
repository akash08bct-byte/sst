import { check, type Q } from "./db.js";
export const sources = `select 'order:'||o.id id,o.ref name,o.branch,null::text farm,o.amount::text amount,i.kind category,o.supplier from orders o join items i on i.id=o.item where o.status='Received'
union all select 'trip:'||t.id,t.ref,f.branch,f.id,(t.charges+t.fuel)::text,'Transport',null from trips t join requests r on r.id=t.request join farms f on f.id=r.farm where t.status='Delivered'
union all select 'expense:'||e.id,e.invoice,e.branch,e.farm,e.amount::text,e."categoryName",e.supplier from expenses e where e.status='Approved'`;
export async function books(
  q: Q,
  branch: string | null,
  b: any,
  global: boolean,
) {
  const where = "($1::text is null or branch=$1)";
  const args = [
    branch,
    b.farm || null,
    b.period || null,
    b.from || null,
    b.to || null,
  ];
  const filter =
    where +
    " and ($2::text is null or farm=$2) and ($3::text is null or period=$3) and ($4::date is null or day>=$4) and ($5::date is null or day<=$5)";
  const vouchers = await q(
    "select *,day::text as date,amount::text as value,exists(select 1 from voucher_files where voucher=v.id) attached from vouchers v where " +
      filter +
      " order by day desc,created desc limit 1001",
    ...args,
  );
  if (vouchers.length > 1000)
    return {
      limit: true,
      branches: await q(
        "select id,name from branches where status<>'Deleted' and ($1::text is null or id=$1)",
        branch,
      ),
      periods: await q("select id,name from periods"),
      farms: await q(
        "select id,name from farms where status<>'Deleted' and " + where,
        branch,
      ),
    };
  const totals = await q(
    `select account,coalesce(sum(signed) filter(where ($3::text is null or period=$3) and ($4::date is null or day>=$4)),0)::text movement,sum(signed)::text balance from journal where ${where} and ($2::text is null or farm=$2) and day<=least(coalesce($5::date,'infinity'::date),coalesce((select ends from periods where id=$3),'infinity'::date)) group by account`,
    ...args,
  );
  return {
    vouchers,
    totals,
    company: (await q("select * from books"))[0],
    periods: await q(
      "select id,name,locked,starts::text,ends::text from periods order by starts desc",
    ),
    accounts: await q("select * from accounts order by name"),
    centres: await q("select * from centres"),
    types: await q("select * from voucher_types"),
    branches: await q(
      "select id,name from branches where status<>'Deleted' and ($1::text is null or id=$1)",
      branch,
    ),
    farms: await q(
      "select id,name,branch from farms where status<>'Deleted' and " + where,
      branch,
    ),
    suppliers: global
      ? await q("select id,name from suppliers where status='Active'")
      : [],
    sources: await q(
      "select * from (" +
        sources +
        ") s where " +
        where +
        " and not exists(select 1 from vouchers v where v.source=s.id)",
      branch,
    ),
    events: await q(
      "select e.id::text,e.created,e.event,e.actor,e.note,v.number from financial_events e left join vouchers v on v.id=e.voucher where ($1::text is null or v.branch=$1) order by e.id desc limit 150",
      branch,
    ),
    connection: global
      ? (await q("select seen from connector"))[0]?.seen
      : null,
    enabled: process.env.TALLY_ENABLED === "yes",
  };
}
