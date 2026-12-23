import { randomBytes } from "node:crypto";
import { check } from "./db.js";
const visits = new Map<string, { session: string; until: number }>();
const deadline = () => Date.now() + 15 * 60_000;
setInterval(() => {
  for (const [key, v] of visits) if (v.until <= Date.now()) visits.delete(key);
}, 60000).unref();
export function unlock(session: string) {
  const visit = randomBytes(32).toString("hex");
  visits.set(visit, { session, until: deadline() });
  return { visit };
}
export function validateVisit(session: string, key: string, close = false) {
  const v = visits.get(key);
  check(
    v && v.session === session && v.until > Date.now(),
    "Open Users again to confirm your password",
    403,
  );
  if (close) visits.delete(key);
  else v.until = deadline();
}
export function rotateVisit(previous: string, next: string) {
  for (const v of visits.values()) if (v.session === previous) v.session = next;
}
