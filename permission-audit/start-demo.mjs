import { server, users, labels, tx, require } from "./fixture.mjs";
import fs from "node:fs";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
const bcrypt = require("bcryptjs");
await new Promise((resolve) => server.close(resolve));
const file = new URL("./demo-logins.txt", import.meta.url);
const names = Object.keys(users);
if (!fs.existsSync(file) || process.argv.includes("--reset-demo-defaults")) {
  const entries = names.map((n) =>
    [labels[n], n, n.toLowerCase() + "@123"].join("\t"),
  );
  fs.writeFileSync(
    file,
    [
      "SST TEST ONLY  |  http://127.0.0.1:5174",
      "Role\tUsername\tPassword",
      ...entries,
    ].join("\r\n"),
    { mode: 0o600 },
  );
}

const pairs = fs
  .readFileSync(file, "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(2)
  .map((line) => line.split("\t"));
if (pairs.length !== 13 || new Set(pairs.map((p) => p[2])).size !== 13)
  throw Error("Check demo credential list");
for (const name of names) {
  const pass = pairs.find((row) => row[1] === name)?.[2];
  if (!pass || pass.length < 6) throw Error("Missing demo password");
  const digest = await bcrypt.hash(pass, 12);

  await tx((q) =>
    q("update secrets set password=$1 where account=$2", digest, users[name]),
  );
}
process.env.ORIGIN = "http://127.0.0.1:5174";
server.listen(5174, "127.0.0.1");
await once(server, "listening");
console.log("SST demo ready at " + process.env.ORIGIN);
