import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { check, add, type Q } from "./db.js";
import { password } from "./auth.js";

type Entry = { value: string; digest: string; until: number };
const pending = new Map<string, Entry>();
setInterval(() => {
  for (const [id, item] of pending)
    if (item.until <= Date.now()) pending.delete(id);
}, 30000).unref();

export function available(row: any) {
  const item = pending.get(row.account);
  if (
    item &&
    row.forced &&
    row.status === "Active" &&
    item.until > Date.now() &&
    row.password === item.digest
  )
    return item;
}
export async function privileged(q: Q, u: any) {
  if (u.permissions !== "*" || u.scope !== "all") return false;
  return !!(
    await q(
      "select id from roles where id=$1 and name='SST Admin' and status='Active'",
      u.role,
    )
  ).length;
}
export async function verify(q: Q, u: any, b: any) {
  check(await privileged(q, u), "SST Admin required", 403);
  const [admin] = await q(
    "select password from secrets where account=$1 and not forced",
    u.id,
  );
  check(
    admin &&
      typeof b.currentPassword === "string" &&
      Buffer.byteLength(b.currentPassword) <= 72 &&
      (await bcrypt.compare(b.currentPassword, admin.password)),
    "Check your administrator password",
    403,
  );
}
export async function audit(
  q: Q,
  actor: string,
  reference: string,
  action: string,
) {
  await add(
    q,
    "history",
    { resource: "users", reference, action, details: "{}" },
    actor,
  );
}
export async function reveal(q: Q, u: any, id: string) {
  const [row] = await q(
    "select s.account,s.password,s.forced,u.status from secrets s join users u on u.id=s.account where u.id=$1",
    id,
  );
  const item = row && available(row);
  check(item && id !== u.id, "Password Reset Required", 409);
  await audit(q, u.id, id, "password.reveal");
  return { temporaryPassword: item.value };
}
// Publish only after commit. Neither the command cache nor audit contains the secret.
export class Issuance {
  private issued?: { id: string; item: Entry };
  async generate(q: Q, u: any, id: string) {
    const value = randomBytes(18).toString("base64url"),
      digest = await password(value);
    this.issued = { id, item: { value, digest, until: Date.now() + 900000 } };
    await audit(q, u.id, id, "password.reveal");
    return digest;
  }
  publish(data: any) {
    if (!this.issued) return data;
    const { id, item } = this.issued;
    pending.set(id, item);
    return { ...data, temporaryPassword: item.value };
  }
}
export function forget(id: string) {
  pending.delete(id);
}
