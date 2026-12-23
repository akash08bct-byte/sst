import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
export const local =
  process.env.EMBEDDED === "1" && process.env.NODE_ENV !== "production";
const pg = local
  ? new PGlite(process.env.TEST_DB ? "memory://" : "./.data")
  : null;
const prisma = pg ? null : new PrismaClient();
if (
  pg &&
  !(await pg.query("select 1 from pg_tables where tablename='users'")).rows
    .length
)
  await pg.exec(
    readFileSync("backend/prisma/migrations/001_init/migration.sql", "utf8"),
  );
if (
  pg &&
  !(await pg.query("select 1 from pg_tables where tablename='vouchers'")).rows
    .length
)
  await pg.exec(
    readFileSync("backend/prisma/migrations/002_finance/migration.sql", "utf8"),
  );
if (
  pg &&
  !(
    await pg.query(
      "select 1 from pg_tables where tablename='tutorial_progress'",
    )
  ).rows.length
)
  await pg.exec(
    readFileSync(
      "backend/prisma/migrations/003_tutorial/migration.sql",
      "utf8",
    ),
  );
if (
  pg &&
  !(
    await pg.query(
      "select 1 from pg_tables where tablename='activity_legacy_refs'",
    )
  ).rows.length
)
  await pg.exec(
    readFileSync(
      "backend/prisma/migrations/004_activity_refs/migration.sql",
      "utf8",
    ),
  );
export function check(
  ok: any,
  message = "Invalid operation",
  code = 422,
): asserts ok {
  if (!ok) throw Object.assign(new Error(message), { http: code });
}
export type Q = (s: string, ...p: any[]) => Promise<any[]>;
export async function tx(fn: (q: Q) => Promise<any>) {
  if (pg)
    return pg.transaction((t) =>
      fn(async (s, ...p) => (await t.query(s, p)).rows),
    );
  return prisma!.$transaction(
    async (t) => {
      await t.$queryRawUnsafe("select 1 from pg_advisory_xact_lock(7991)");
      return fn((s, ...p) => t.$queryRawUnsafe(s, ...p));
    },
    { timeout: 15000 },
  );
}
export async function add(
  q: Q,
  t: string,
  data: any,
  actor: string,
  status = "Active",
  ref?: string,
) {
  const id = randomUUID(),
    d = {
      id,
      ...(t === "activities"
        ? {}
        : {
            ref: ref || t.slice(0, 3).toUpperCase() + "-" + id.slice(0, 8),
          }),
      actor,
      status,
      ...data,
    };
  return (
    await q(
      "insert into " +
        t +
        " (" +
        Object.keys(d).map((k) => '"' + k + '"') +
        ") values (" +
        Object.keys(d).map((_, i) => "$" + (i + 1)) +
        ") returning *",
      ...Object.values(d),
    )
  )[0];
}
