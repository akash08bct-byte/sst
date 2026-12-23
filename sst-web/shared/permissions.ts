import { fields, editable, actions, management } from "./catalog.js";
export const scopeLabels: Record<string, string> = {
  assigned: "Assigned farms",
  branch: "Own branch",
  all: "All branches",
};
export function pages(scope: string) {
  const groups: Record<string, string[]> = {};
  for (const page of Object.keys(fields)) {
    if (["settings", "history", "roles"].includes(page)) continue;
    if (page === "users") {
      if (scope === "branch") groups.users = ["view", "edit"];
      continue;
    }
    if (
      scope !== "all" &&
      ![
        "activities",
        "farms",
        "requests",
        "visits",
        "ledger",
        "trips",
        "payments",
        "exports",
        "items",
        "categories",
        "expenses",
        ...(scope === "branch" ? ["branches", "orders", "lots"] : []),
      ].includes(page)
    )
      continue;
    const create =
      !["ledger", "exports"].includes(page) &&
      (scope === "all" ||
        !["branches", "farms", "items", "categories"].includes(page) ||
        (page === "farms" && scope === "branch"));
    groups[page] = [
      "view",
      ...(create ? ["create"] : []),
      ...(editable[page] ? management : []),
      ...(actions[page] || []),
    ];
  }
  if (scope !== "assigned")
    groups.finance = [
      "view",
      "create",
      "approve",
      "reverse",
      "export",
      "reconcile",
      ...(scope === "all" ? ["manage"] : []),
    ];
  return groups;
}
export const restrictions = [
  "staff.supervisor",
  "stock.feed",
  "stock.medicine",
  "transport.dispatches",
];
export function validPermissions(value: string, scope: string, existing = "") {
  const grants = new Set(value.split(" "));
  const allowed = new Set(
    Object.entries(pages(scope)).flatMap(([page, list]) =>
      list.map((a) => page + "." + a),
    ),
  );
  if (scope === "branch") allowed.add("supervisors.manage");
  const old = existing.split(" ");
  for (const flag of restrictions) {
    if (grants.has(flag) !== old.includes(flag)) return false;
    if (old.includes(flag)) allowed.add(flag);
  }
  if (value === "none") return true;
  if (grants.has("users.view") !== grants.has("supervisors.manage"))
    return false;
  return [...grants].every(
    (key) =>
      allowed.has(key) &&
      (restrictions.includes(key) ||
        key === "supervisors.manage" ||
        grants.has(key.split(".")[0] + ".view")),
  );
}
