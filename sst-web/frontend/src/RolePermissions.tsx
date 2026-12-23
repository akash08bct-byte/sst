import { useState } from "react";
import { pages, scopeLabels, restrictions } from "../../shared/permissions.js";
type Label = (key: string) => string;
function pageName(key: string, label: Label) {
  return key === "users" ? "Users (branch supervisors)" : label(key);
}
const flags: Record<string, string> = {
  "staff.supervisor": "Supervisor profile",
  "stock.feed": "Feed",
  "stock.medicine": "Medicine",
  "transport.dispatches": "Dispatch requests only",
};
function limits(keys: string[]) {
  const active = keys
    .filter((k) => restrictions.includes(k))
    .map((k) => flags[k]);
  return active.length ? (
    <small className="block text-emerald-800"> {active.join(" ? ")}</small>
  ) : null;
}
export function PermissionSummary({
  value,
  label,
}: {
  value: string;
  label: Label;
}) {
  if (value === "*") return <strong>All pages and actions</strong>;
  const keys = value.split(" "),
    groups = new Map<string, string[]>();
  for (const k of keys) {
    if (restrictions.includes(k) || k === "supervisors.manage") continue;
    const [page, a] = k.split(".");
    if (!page || !a) continue;
    groups.set(page, [...(groups.get(page) || []), label(a)]);
  }
  const rows = [...groups].map(([page, list]) => (
    <span key={page} className="block whitespace-normal">
      <strong>{pageName(page, label)}</strong> ? {list.join(", ")}
    </span>
  ));
  return (
    <span className="block whitespace-normal text-sm">
      {!rows.length && "No page access"}
      {rows.slice(0, 3)}
      {rows.length > 3 && (
        <details>
          <summary className="text-emerald-800 cursor-pointer">
            Show {rows.length - 3} more pages
          </summary>
          {rows.slice(3)}
        </details>
      )}
      {limits(keys)}
    </span>
  );
}
export function PermissionEditor({ row, label }: { row: any; label: Label }) {
  const [scope, setScope] = useState<string>(row?.scope || "");
  const [selected, setSelected] = useState<string[]>(
    row?.permissions?.split(" ").filter((key: string) => key !== "none") || [],
  );
  const grants = new Set(selected);
  if (grants.has("users.view")) grants.add("supervisors.manage");
  function toggle(page: string, a: string) {
    const next = new Set(selected),
      key = page + "." + a;
    if (next.has(key)) {
      next.delete(key);
      if (a === "view") {
        for (const item of next)
          if (item.startsWith(page + ".")) next.delete(item);
        if (page === "users") next.delete("supervisors.manage");
      }
    } else {
      next.add(key);
      next.add(page + ".view");
    }
    setSelected([...next]);
  }
  return (
    <div className="grid gap-3 min-w-0">
      {row ? (
        <p>
          <b>{scopeLabels[scope]}</b> ? Changes apply to everyone assigned this
          role.{limits(selected)}
        </p>
      ) : (
        <label>
          Scope
          <select
            name="scope"
            value={scope}
            required
            onChange={(e) => {
              setScope(e.target.value);
              setSelected([]);
            }}
          >
            <option value="">Select scope</option>
            {Object.entries(scopeLabels).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <input
        type="hidden"
        name="permissions"
        value={[...grants].join(" ") || "none"}
      />
      {scope && (
        <>
          <div>
            <b>Page permissions</b>
            {!selected.some((key) => key.endsWith(".view")) && (
              <p>No page access selected</p>
            )}
            <p className="text-sm">
              Choosing an action includes View. Clear View to remove access to
              that page.
            </p>
          </div>
          <div
            className="overflow-y-auto border rounded-xl divide-y"
            style={{ maxHeight: "43vh" }}
          >
            {Object.entries(pages(scope)).map(([page, actions]) => (
              <div
                key={page}
                role="group"
                aria-label={pageName(page, label)}
                className="p-3"
              >
                <strong>{pageName(page, label)}</strong>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                  {actions.map((a) => (
                    <label
                      key={a}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        minHeight: 32,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        className="accent-emerald-800 size-4"
                        checked={grants.has(page + "." + a)}
                        onChange={() => toggle(page, a)}
                      />
                      {label(a)}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
