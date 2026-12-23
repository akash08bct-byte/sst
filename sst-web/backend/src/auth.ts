import { rotateVisit } from "./userVisit.js";
import {
  randomBytes,
  createHash,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import bcrypt from "bcryptjs";
import { authenticator } from "otplib";
import { check, type Q } from "./db.js";
export const token = () => randomBytes(32).toString("hex");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const key = Buffer.from(process.env.KEY || "", "hex");
check(key.length === 32, "Set KEY to 32 random bytes in hex");
function encrypt(s: string) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", key, iv);
  return Buffer.concat([iv, c.update(s), c.final(), c.getAuthTag()]).toString(
    "hex",
  );
}
function decrypt(s: string) {
  const b = Buffer.from(s, "hex"),
    c = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  c.setAuthTag(b.subarray(-16));
  return Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString();
}
export async function password(s: string) {
  check(
    typeof s === "string" && s.length >= 12 && Buffer.byteLength(s) <= 72,
    "Password must be 12–72 bytes",
  );
  return bcrypt.hash(s, 12);
}
export const identity =
  "select u.*,r.permissions,r.scope from users u join roles r on r.id=u.role ";
export async function auth(q: Q, route: string, b: any, req: any, res: any) {
  const mobile = req.get("X-Client") === "android";
  const cookie = (name: string) =>
    req.headers.cookie
      ?.split("; ")
      .find((v: string) => v.startsWith(name + "="))
      ?.split("=")[1] || "";
  const access = hash(
    mobile ? req.get("Authorization")?.slice(7) || "" : cookie("access"),
  );
  let id, previous;
  if (route === "recover") {
    const [row] = await q(
      "update secrets set password=$1,reset=null,forced=false where reset=$2 and deadline>now() returning account",
      await password(b.password),
      hash(b.token),
    );
    check(row, "Invalid reset link");
    await q('delete from "Session" where account=$1', row.account);
    return {};
  }
  if (route === "login") {
    const [user] = await q(
      identity + " where username=$1 and u.status='Active'",
      b.username,
    );
    const [s] = await q(
      "select * from secrets where account=$1",
      user?.id || "",
    );
    check(
      s &&
        typeof b.password === "string" &&
        (await bcrypt.compare(b.password, s.password)),
      "Invalid credentials",
      401,
    );
    id = user.id;
    if (s.otp)
      check(
        authenticator.check(String(b.code), decrypt(s.otp)),
        "Enter authenticator code",
        401,
      );
    else if (user.permissions === "*" || b.enroll) {
      if (!b.setup) {
        const secret = authenticator.generateSecret();
        return {
          secret,
          setup: encrypt(JSON.stringify([id, secret, Date.now()])),
        };
      }
      const [owner, secret, time] = JSON.parse(decrypt(b.setup));
      check(
        owner === id &&
          Date.now() - time < 300000 &&
          authenticator.check(String(b.code), secret),
        "Invalid enrollment",
      );
      await q(
        "update secrets set otp=$2 where account=$1",
        id,
        encrypt(secret),
      );
    }
    if (s.forced || b.newPassword) {
      check(b.newPassword, "Choose a new password for your first sign-in");
      check(b.newPassword !== b.password, "Choose a different password");
      await q(
        "update secrets set reset=null,deadline=null,forced=false,password=$2 where account=$1",
        id,
        await password(b.newPassword),
      );
      await q('delete from "Session" where account=$1', id);
    }
  } else if (route === "refresh") {
    const [row] = await q(
      'delete from "Session" where refresh=$1 and until>now() returning account,id',
      hash(mobile ? b.refresh : cookie("refresh")),
    );
    check(row, "Sign in again", 401);
    id = row.account;
    previous = row.id;
  } else {
    const [u] = await q(
      identity +
        " join \"Session\" s on s.account=u.id where s.id=$1 and s.expires>now() and u.status='Active'",
      access,
    );
    check(u, "Sign in again", 401);
    if (route === "logout") {
      await q(
        'delete from "Session" where account=$1 and (id=$2 or $3)',
        u.id,
        access,
        b.all === true,
      );
      return {};
    }
    res.locals.session = access;
    return u;
  }
  const pair = { access: token(), refresh: token() };
  await q(
    `insert into "Session" values($1,$2,$3,now()+interval '10 minutes',now()+interval '7 days')`,
    hash(pair.access),
    id,
    hash(pair.refresh),
  );
  if (previous) rotateVisit(previous, hash(pair.access));
  if (mobile) return pair;
  for (const [k, v] of Object.entries(pair))
    res.cookie(k, v, {
      sameSite: "strict",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/api/v1",
      maxAge: 604800000,
    });
  return {};
}
