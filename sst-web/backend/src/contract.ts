import { fields, actions, management, editable } from "../../shared/catalog.js";
const paths: any = {};
function route(path: string, method: string, keys: string[], tag: string) {
  const parameters: any[] = [];
  if (path.includes("{id}"))
    parameters.push({
      in: "path",
      name: "id",
      required: true,
      schema: { type: "string" },
    });
  if (method === "get")
    for (const name of [
      "page",
      "search",
      "from",
      "to",
      "branch",
      "farm",
      "item",
      "status",
      "vehicle",
      "driver",
    ])
      parameters.push({ name, in: "query", schema: { type: "string" } });
  else
    for (const name of [
      "X-SST",
      ...(tag === "auth" || tag === "tutorial" || path.endsWith("/reveal")
        ? []
        : ["Idempotency-Key"]),
    ])
      parameters.push({
        name,
        in: "header",
        required: true,
        schema: { type: "string" },
        example:
          name === "X-SST" ? "1" : "de19a38a-f424-435a-a845-c45e6c001566",
      });
  const json = (schema: any) => ({ "application/json": { schema } });
  paths[path] ??= {};
  paths[path][method] = {
    tags: [tag],
    parameters,
    security:
      tag === "auth" && !path.endsWith("logout")
        ? []
        : [{ bearer: [] }, { cookie: [] }],
    requestBody:
      method === "get"
        ? undefined
        : {
            required: true,
            content: json({
              type: "object",
              properties: Object.fromEntries(
                (tag === "users" &&
                path.startsWith("/users") &&
                keys.includes("currentPassword")
                  ? [...keys, "visit?"]
                  : keys
                ).map((k) => [
                  k.replace("?", ""),
                  {
                    type:
                      k === "version"
                        ? "integer"
                        : k === "generate?"
                          ? "boolean"
                          : "string",
                  },
                ]),
              ),
              required: keys.filter(
                (k) =>
                  !k.endsWith("?") &&
                  !(path.startsWith("/users") && k === "currentPassword"),
              ),
            }),
          },
    responses: {
      200: {
        description:
          tag === "users" &&
          method === "post" &&
          ["/users", "/users/{id}/password", "/users/{id}/reveal"].includes(
            path,
          )
            ? "SST Admin confirms currentPassword or supplies visit from /user-visit/unlock. Omit password on creation or set generate=true on reset for a generated credential. data.temporaryPassword is returned only on fresh issuance or authenticated reveal. Reveal is available for at most 15 minutes."
            : "Success",
        content: json({ type: "object", properties: { data: {} } }),
      },
      default: {
        description: "Validation, access or conflict error",
        content: json({
          type: "object",
          properties: { error: { type: "string" } },
        }),
      },
    },
  };
}
for (const [t, f] of Object.entries(fields)) {
  route("/" + t, "get", [], t);
  route("/" + t + "/{id}", "get", [], t);
  if (!["history", "ledger", "exports"].includes(t))
    route(
      "/" + t,
      "post",
      f
        .split(" ")
        .concat(t === "users" ? ["password?", "currentPassword?"] : []),
      t,
    );
  if (editable[t])
    for (const action of management)
      route(
        "/" + t + "/{id}/" + action,
        "post",
        [
          "version",
          ...(action === "edit"
            ? editable[t].split(" ").map((x) => x.replace("?", "") + "?")
            : ["reason?"]),
        ],
        t,
      );
  for (const a of actions[t] || [])
    route(
      "/" + t + "/{id}/" + a,
      "post",
      a === "password"
        ? [
            "version",
            "currentPassword",
            "newPassword?",
            "confirmPassword?",
            "generate?",
          ]
        : t === "users" && a === "reset"
          ? ["version", "currentPassword"]
          : ["version", "quantity?", "reason?", "lot?"],
      t,
    );
}
route("/user-visit/unlock", "post", ["currentPassword"], "users");
route("/user-visit/close", "post", ["visit"], "users");
route("/users/{id}/reveal", "post", ["currentPassword"], "users");
route("/finance", "get", [], "finance");
for (const [action, params] of Object.entries({
  company: "name address? tax? tally",
  period: "name starts ends",
  lock: "period",
  account: "name kind groupname tally supplier? category? tax?",
  centre: "name tally",
  map: "kind tally",
  create:
    "number kind day period branch farm? centre? debit credit amount narration invoice? source? method? against? file?",
  reverse: "id number period day note",
  submit: "id",
  approve: "id",
  reject: "id note",
  clear: "id note",
  confirm: "id note",
  reconcile: "id note",
  fail: "id note",
  retry: "id note",
  export: "id",
  queue: "id",
  file: "id",
  register: "",
  revoke: "",
  masters: "",
}))
  route(
    "/finance/" + action,
    "post",
    params ? params.split(" ") : [],
    "finance",
  );
route("/tutorial", "post", ["state", "checkpoint?"], "tutorial");
route("/me", "get", [], "auth");
route(
  "/auth/login",
  "post",
  ["username", "password", "newPassword?", "code?", "setup?"],
  "auth",
);
route("/auth/logout", "post", [], "auth");
route("/auth/refresh", "post", ["refresh?"], "auth");
route("/auth/recover", "post", ["token", "password"], "auth");
export const contract = {
  openapi: "3.0.3",
  info: { title: "SST Farm Management", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearer: { type: "http", scheme: "bearer" },
      cookie: { type: "apiKey", in: "cookie", name: "access" },
    },
  },
  paths,
};
