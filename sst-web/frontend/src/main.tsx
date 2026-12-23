import { PermissionEditor, PermissionSummary } from "./RolePermissions.js";
import { scopeLabels } from "../../shared/permissions.js";
import { PasswordCell, TemporaryDialog } from "./TemporaryDialog.js";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  fields,
  links,
  numbers,
  actions,
  editable,
  management,
  manageable,
} from "../../shared/catalog.js";
import "./app.css";
import { RowActions } from "./RowActions.js";
import { formatDateTime } from "./dateTime.js";
import Finance from "./Finance.js";
import { useTour } from "./onboarding/Tour.js";
let rotating: Promise<any> | undefined;
async function api(
  path: string,
  body?: any,
  key = crypto.randomUUID(),
  retry = true,
): Promise<any> {
  const response = await fetch("/api/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-SST": "1",
      "Idempotency-Key": key,
    },
    body: JSON.stringify(body),
  });
  if (response.status === 401 && retry && !path.startsWith("auth/")) {
    await (rotating ??= api("auth/refresh", {}).finally(
      () => (rotating = undefined),
    ));
    return api(path, body, key, false);
  }
  const json = await response.json();
  if (json.error) throw Error(json.error);
  return json.data;
}
const names: Record<string, string> = {
  password: "Change password",
  currentPassword: "Your admin password",
  newPassword: "New password",
  confirmPassword: "Confirm new password",
  reveal: "Show Password",
  generate: "Reset Password",
  finance: "Accounts",
  home: "Overview",
  lots: "Stock batches",
  ledger: "Stock movements",
  exports: "Tally review",
  history: "Audit trail",
  activities: "Daily activity",
};
const tamil: Record<string, string> = {
  home: "கண்ணோட்டம்",
  branches: "கிளைகள்",
  farms: "பண்ணைகள்",
  users: "பயனர்கள்",
  requests: "கோரிக்கைகள்",
  lots: "இருப்பு",
  expenses: "செலவுகள்",
  payments: "பணம்",
  activities: "தினசரி பதிவு",
  items: "பொருட்கள்",
  vehicles: "வாகனங்கள்",
  drivers: "ஓட்டுநர்கள்",
  trips: "பயணங்கள்",
  suppliers: "வழங்குநர்கள்",
};
const title = (k: string) => names[k] || k[0].toUpperCase() + k.slice(1);
const choices: any = {
  kind: ["Feed", "Medicine"],
  scope: ["assigned", "branch", "all"],
};
function App() {
  const [u, user] = useState<any>(),
    [current, go] = useState("home"),
    [data, set] = useState<any>({}),
    [error, warn] = useState(""),
    [setup, mfa] = useState<any>({}),
    [realModal, show] = useState<any>(),
    [busy, wait] = useState(false),
    [ta, lang] = useState(false),
    [query, filter] = useState(""),
    [page, turn] = useState(0);
  const label = (k: string) => (ta && tamil[k]) || title(k);
  const can = (t: string, a: string) =>
    u?.permissions === "*" || u?.permissions.split(" ").includes(t + "." + a);
  const tabs = Object.keys(fields).filter((t) => can(t, "view"));
  const tour = useTour(api, u, data, tabs, can, label, current);
  const tab = tour.step?.page || current;
  const [visit, setVisit] = useState("");
  const gated = !!u?.canManageCredentials && current === "users" && !tour.step;
  useEffect(() => {
    if (!gated) {
      setVisit("");
      return;
    }
    if (!visit) return;
    function lock() {
      show(null);
      setVisit("");
    }
    window.addEventListener("pagehide", lock);
    return () => {
      window.removeEventListener("pagehide", lock);
      void api("user-visit/close", { visit }).catch(() => {});
    };
  }, [gated, visit]);
  const modal = tour.step
    ? tour.step.form && tab !== "finance"
      ? { a: tour.step.form }
      : null
    : realModal;
  useEffect(() => {
    api("me")
      .then(user)
      .catch(() => {});
  }, []);
  const searchTimer = React.useRef<number | undefined>(undefined);
  const latest = React.useRef(0);
  const loadedTab = React.useRef("");
  useEffect(
    () => () => window.clearTimeout(searchTimer.current),
    [tab, gated, visit, tour.step],
  );
  function applyFilters(form: HTMLFormElement, delay = 0) {
    window.clearTimeout(searchTimer.current);
    const params = new URLSearchParams(new FormData(form) as any);
    params.set("search", (params.get("search") || "").trim());
    const apply = () => {
      turn(0);
      filter(params.toString());
    };
    if (delay) searchTimer.current = window.setTimeout(apply, delay);
    else apply();
  }
  async function load(filterOnly = false) {
    if (!u) return;
    const request = ++latest.current;
    try {
      if (
        filterOnly &&
        loadedTab.current === current &&
        tabs.includes(current)
      ) {
        const rows = await api(current + "?page=" + page + "&" + query);
        if (request === latest.current)
          set((previous: any) => ({ ...previous, [current]: rows }));
        return;
      }
      loadedTab.current = "";
      const entries = await Promise.all(
        tabs.map(async (t) => [
          t,
          await api(t + (t === tab ? "?page=" + page + "&" + query : "")),
        ]),
      );
      const stats = await api("dashboard");
      if (request !== latest.current) return;
      loadedTab.current = current;
      set({ ...Object.fromEntries(entries), stats });
    } catch (e: any) {
      if (request === latest.current) warn(e.message);
    }
  }
  useEffect(() => {
    load(true);
  }, [u, current, query, page]);
  useEffect(() => {
    if (!setup.secret || u) return;
    const timer = window.setTimeout(() => {
      mfa({});
      warn("Setup key expired. Click Continue and scan the new QR code.");
    }, 295000);
    return () => window.clearTimeout(timer);
  }, [setup, u]);
  async function submit(e: any) {
    e.preventDefault();
    if (busy) return;
    const b = Object.fromEntries(new FormData(e.target));
    wait(true);
    warn("");
    try {
      if (!u) {
        const code = String(b.code || "").replace(/\s/g, "");
        if (setup.secret && !/^\d{6}$/.test(code))
          throw Error("Enter the six digits shown in your authenticator app.");
        const result = await api("auth/login", {
          ...b,
          code,
          setup: setup.setup,
        });
        if (result.setup) mfa({ ...result, account: b.username });
        else user(await api("me"));
      } else {
        if (gated && !visit) {
          const grant = await api("user-visit/unlock", {
            currentPassword: b.currentPassword,
          });
          setVisit(grant.visit);
          return;
        }
        const { row, a, key } = modal;

        const result = await api(
          tab +
            (row
              ? "/" + row.id + "/" + (a === "generate" ? "password" : a)
              : ""),
          {
            ...b,
            version: row?.version,
            ...(gated ? { visit } : {}),
            ...(a === "generate" ? { generate: true } : {}),
          },

          key,
        );
        if (result.token)
          alert("Private reset token • 15 minutes\n" + result.token);
        if (result.temporaryPassword && !document.hidden)
          show({
            a: "issued",
            username: row?.username || result.username,
            value: result.temporaryPassword,
          });
        else show(null);
        if (a === "password") {
          alert(
            "Password changed for " +
              row.username +
              ". All sessions for this account have ended.",
          );
          if (row.id === u.id) {
            location.reload();
            return;
          }
        }
        await load();
      }
    } catch (e: any) {
      if (e.message === "Open Users again to confirm your password") {
        show(null);
        setVisit("");
      }
      if (modal?.a === "reveal" && e.message === "Password Reset Required") {
        show(null);
        await load();
      }
      warn(
        u && e.message === "Check your administrator password"
          ? `Enter the current sign-in password for ${u.username} on this site. The selected user's password and authenticator codes won't work here.`
          : e.message === "Invalid enrollment"
            ? "Code did not match. Check automatic time on your phone and use the next code for the QR shown here. If needed, restart setup."
            : e.message,
      );
    } finally {
      wait(false);
    }
  }
  const alertBox = error && (
    <p role="alert" className="text-red-700 p-2">
      {error}
    </p>
  );
  if (!u)
    return (
      <main className="min-h-screen grid place-items-center bg-[#113f32] p-5">
        <section className="p-9 w-full max-w-md">
          <b className="text-emerald-700">SST / FARM MANAGEMENT</b>
          <h1 className="my-5">Sign in</h1>
          <form onSubmit={submit} className="grid gap-4">
            <label>
              Username
              <input name="username" required />
            </label>
            <label>
              Password
              <input name="password" type="password" required />
            </label>
            {setup.secret && (
              <div className="grid gap-2">
                Scan with your authenticator app within 5 minutes.
                <QRCodeSVG
                  className="mx-auto"
                  size={180}
                  marginSize={4}
                  value={`otpauth://totp/SST:${encodeURIComponent(setup.account)}?secret=${setup.secret}&issuer=SST&algorithm=SHA1&digits=6&period=30`}
                />
                <details>
                  <summary>Manual setup key</summary>
                  <strong>{setup.secret}</strong> · Time based
                </details>
                <button
                  type="button"
                  onClick={() => {
                    mfa({});
                    warn("Click Continue for a fresh QR code.");
                  }}
                >
                  Restart setup
                </button>
              </div>
            )}
            <label>
              Authenticator code
              <input
                key={setup.secret || "login"}
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required={!!setup.secret}
              />
            </label>
            <label>
              New password for first sign-in or change
              <input name="newPassword" type="password" />
            </label>
            {alertBox}
            <button type="submit" disabled={busy}>
              {busy ? "Checking…" : "Continue →"}
            </button>
          </form>
        </section>
      </main>
    );
  const rows = data[tab] || [],
    cols = Object.keys(rows[0] || {}).filter(
      (k) =>
        !["temporaryAvailable", "id", "version", "updated", "actor"].includes(
          k,
        ),
    );
  if (tab === "users" && u.canManageCredentials && cols.includes("username")) {
    cols.splice(cols.indexOf("username") + 1, 0, "Password");
  }
  const display = (r: any) => r.name || r.username || r.registration || r.ref;
  const open = (a: string, row?: any) => {
    warn("");
    show({ a, row, key: crypto.randomUUID() });
  };
  function fillFarmLocation(event: React.ChangeEvent<HTMLSelectElement>) {
    const branch = data.branches.find((b: any) => b.id === event.target.value);
    const location = event.target.form?.elements.namedItem("location");
    if (!(location instanceof HTMLInputElement)) return;
    const previous = location.dataset.branchAddress || "";
    const address = branch?.address || branch?.name || "";
    if (!location.value.trim() || location.value === previous) {
      location.value = address;
    }
    location.dataset.branchAddress = address;
  }
  const workflow = (actions[tab] || []).filter((a) => can(tab, a));
  const controls = editable[tab] ? management.filter((a) => can(tab, a)) : [];
  const usersPage = tab === "users";
  const hasMenu = controls.length > 0 || (usersPage && workflow.length > 0);
  function rowMenu(row: any) {
    if (
      row.status === "Archived" ||
      (tab === "roles" && row.permissions === "*")
    )
      return [];
    const manage = manageable(tab, row.status) ? controls : [];
    if (!usersPage) return manage;
    if (row.id === u.id) return workflow.filter((a) => a === "password");
    const available = workflow.filter((a) =>
      a === "enable" ? row.status === "Inactive" : row.status === "Active",
    );
    return [
      ...manage.filter((a) => a === "edit"),
      ...available,
      ...manage.filter((a) => a !== "edit"),
    ];
  }
  const keys =
    ["reveal", "generate", "reset"].includes(modal?.a) && tab === "users"
      ? []
      : modal?.a === "password"
        ? ["newPassword", "confirmPassword"]
        : modal?.a === "edit"
          ? editable[tab].split(" ")
          : modal?.row
            ? [
                "dispatch",
                "deliver",
                "return",
                "consume",
                "inward",
                "damage",
              ].includes(modal.a)
              ? ["quantity", "reason?"]
              : modal.a === "approve" && tab === "requests"
                ? ["quantity", "reason?"]
                : modal.a === "receive"
                  ? ["lot"]
                  : ["reason?"]
            : fields[tab]?.split(" ");
  return (
    <div
      className="md:flex"
      data-practice={!!tour.step}
      onSubmitCapture={(e) => {
        if (tour.active) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {tour.overlay}
      <aside className="bg-[#103e32] text-white md:w-60 shrink-0 md:sticky top-0 md:h-screen overflow-auto p-4">
        <div className="flex items-center gap-3 p-3 mb-6">
          <strong className="bg-lime-200 rounded-xl p-2 text-emerald-950 text-xl">
            SST
          </strong>
          Farm Management
        </div>
        <nav className="flex md:block overflow-auto">
          {[
            "home",
            ...(can("finance", "view") && u.scope !== "assigned"
              ? ["finance"]
              : []),
            ...tabs,
          ].map((t) => (
            <button
              key={t}
              data-nav={t}
              className={tab === t ? "active" : ""}
              onClick={() => {
                go(t);
                filter("");
                turn(0);
                warn("");
              }}
            >
              {label(t)}
            </button>
          ))}
        </nav>
      </aside>
      <main className="p-5 lg:p-10 min-w-0 grow">
        <header className="flex justify-between items-center flex-wrap mb-8">
          <h1>{label(tab)}</h1>
          <div className="flex gap-3 items-center">
            {u.username}
            {tour.help}
            <button data-guide="language" onClick={() => lang(!ta)}>
              {ta ? "English" : "தமிழ்"}
            </button>
            <button
              onClick={async () => {
                await api("auth/logout", {});
                location.reload();
              }}
            >
              Sign out
            </button>
          </div>
        </header>
        {alertBox}
        {gated && !visit ? (
          <section className="max-w-md p-6">
            <form onSubmit={submit} className="grid gap-4">
              <h2 className="text-xl">Open Users</h2>
              <p>
                Confirm your password once for this visit. You can manage
                multiple accounts until you leave Users.
              </p>
              <label>
                Current password for {u.username}
                <input
                  autoFocus
                  type="password"
                  required
                  autoComplete="current-password"
                  name="currentPassword"
                />
              </label>
              <button disabled={busy} className="active">
                {busy ? "Checking?" : "Open Users"}
              </button>
            </form>
          </section>
        ) : tab === "finance" ? (
          <Finance
            key={tour.step ? "preview" : "real"}
            api={api}
            u={u}
            practice={tour.step}
          />
        ) : tab === "home" ? (
          <>
            <div
              data-guide="welcome"
              className="p-7 bg-[#dfeedd] rounded-2xl mb-6"
            >
              <h2 className="text-xl font-semibold mb-2">
                Welcome, {u.username}
              </h2>
              Start with branches and roles, assign supervisors, then register
              farms. Add suppliers, items and stock batches before approving
              requests.
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {tabs.map((t) => (
                <button
                  data-card={t}
                  key={t}
                  onClick={() => go(t)}
                  className="text-left p-5"
                >
                  {label(t)} ↗
                  <strong className="block text-3xl mt-4">
                    {data[t]?.length === 100
                      ? "100+"
                      : (data[t]?.length ?? "…")}
                  </strong>
                </button>
              ))}
            </div>
            {data.history && (
              <section className="my-6 p-6">
                <b>Recent activity</b>
                {data.history.slice(0, 6).map((r: any) => (
                  <p key={r.id} className="border-b py-3">
                    {title(r.resource)} · {r.action} ·{" "}
                    {formatDateTime(r.created)}
                  </p>
                ))}
              </section>
            )}
          </>
        ) : (
          <>
            <form
              key={tab + !!tour.step}
              className="flex gap-2 flex-wrap mb-5"
              onChange={(e) => {
                if (!tour.step)
                  applyFilters(
                    e.currentTarget,
                    e.target instanceof HTMLInputElement &&
                      e.target.name === "search"
                      ? 250
                      : 0,
                  );
              }}
              onSubmit={(e) => {
                e.preventDefault();
                applyFilters(e.currentTarget);
              }}
            >
              <input
                type="search"
                aria-label="Search records"
                placeholder="Search records"
                name="search"
              />
              <input type="date" aria-label="From" name="from" />
              <input type="date" aria-label="Through" name="to" />
              {editable[tab] && (
                <select aria-label="Record status" name="status">
                  <option value="">Current records</option>
                  <option value="Archived">Archived</option>
                </select>
              )}
              <button data-guide="filter">Filter</button>
              {can(tab, "create") &&
                !["history", "ledger", "exports"].includes(tab) && (
                  <button
                    type="button"
                    className="active ml-auto"
                    data-guide="add"
                    onClick={() => open("create")}
                  >
                    ＋ Add record
                  </button>
                )}
            </form>
            <section data-guide="records">
              {!rows.length ? (
                <p className="p-12 text-center">
                  {data[tab] ? "No matching records" : "Loading…"}
                </p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr>
                      {cols.map((k) => (
                        <th key={k}>{title(k)}</th>
                      ))}
                      {!usersPage && !!workflow.length && <th>Workflow</th>}
                      {hasMenu && (
                        <th className="sticky-actions">
                          {usersPage ? "Workflow" : "Actions"}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r: any) => (
                      <tr key={r.id}>
                        {cols.map((k) => {
                          const v = data[links[k]]?.find(
                            (x: any) => x.id === r[k],
                          );
                          return (
                            <td key={k}>
                              <span
                                className={
                                  k === "status"
                                    ? "rounded-full bg-emerald-50 text-emerald-900 px-3 py-1"
                                    : ""
                                }
                              >
                                {tab === "roles" && k === "permissions" ? (
                                  <PermissionSummary
                                    value={r.permissions}
                                    label={label}
                                  />
                                ) : tab === "roles" && k === "scope" ? (
                                  scopeLabels[r.scope]
                                ) : k === "Password" ? (
                                  <PasswordCell
                                    row={r}
                                    self={r.id === u.id}
                                    open={open}
                                  />
                                ) : k === "created" ? (
                                  formatDateTime(r[k])
                                ) : v ? (
                                  display(v)
                                ) : (
                                  r[k]
                                )}
                              </span>
                            </td>
                          );
                        })}
                        {!usersPage && !!workflow.length && (
                          <td>
                            {r.status !== "Archived" &&
                              workflow.map((a) => (
                                <button
                                  data-action={a}
                                  key={a}
                                  onClick={() => open(a, r)}
                                >
                                  {title(a)}
                                </button>
                              ))}
                          </td>
                        )}
                        {hasMenu && (
                          <td className="sticky-actions">
                            <RowActions
                              actions={rowMenu(r)}
                              workflow={usersPage}
                              record={usersPage ? r.username : r.ref}
                              onSelect={(a) => open(a, r)}
                            />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
            <div data-guide="pagination" className="flex gap-4 mt-4">
              <button disabled={!page} onClick={() => turn(page - 1)}>
                Previous
              </button>
              <button
                disabled={rows.length < 100}
                onClick={() => turn(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
        {modal?.a === "issued" ? (
          <TemporaryDialog
            username={modal.username}
            value={modal.value}
            close={() => show(null)}
          />
        ) : (
          modal && (
            <dialog
              style={tab === "roles" ? { width: "min(700px,95vw)" } : undefined}
              key={tab}
              ref={(d) => {
                if (d && !d.open) tour.step ? d.show() : d.showModal();
              }}
              onCancel={() => show(null)}
            >
              <form className="grid gap-4 grid-cols-1" onSubmit={submit}>
                <h2 className="text-xl">
                  {modal.a === "password" ? "Change password" : title(modal.a)}{" "}
                  · {modal.row?.username || modal.row?.ref || label(tab)}
                </h2>
                {tab === "users" &&
                  (modal.a === "create" || modal.a === "generate") && (
                    <p>
                      {modal.a === "generate"
                        ? "This replaces the current password and ends all sessions. "
                        : ""}
                      The system will generate a temporary password. The user
                      must change it at next sign-in.
                    </p>
                  )}
                {modal.a === "reveal" && (
                  <p>Show this temporary password for 30 seconds?</p>
                )}
                {modal.a === "password" && (
                  <p>
                    Use at least 12 characters.{" "}
                    {modal.row.id === u.id
                      ? "You will be signed out."
                      : "The user must choose a new password at next sign-in."}
                  </p>
                )}
                {modal.a === "delete" && (
                  <p>
                    Remove this record from use? Its history will be retained.
                  </p>
                )}
                {modal.a === "archive" && (
                  <p>Move this record to Archived? It will become read-only.</p>
                )}
                {keys.map((x: string) => {
                  const k = x.replace("?", ""),
                    options = data[links[k]] || choices[k];
                  if (tab === "roles" && k === "scope") return null;
                  if (tab === "roles" && k === "permissions")
                    return (
                      <PermissionEditor key={k} row={modal.row} label={label} />
                    );
                  return (
                    <label key={k}>
                      {k === "currentPassword"
                        ? `Your current sign-in password (${u.username})`
                        : k === "password"
                          ? "Initial password"
                          : title(k)}
                      {x.endsWith("?") ? " (optional)" : ""}
                      {options ? (
                        <select
                          name={k}
                          required={x === k}
                          onChange={
                            tab === "farms" && k === "branch"
                              ? fillFarmLocation
                              : undefined
                          }
                        >
                          <option value="">Select…</option>
                          {options.map((r: any) => (
                            <option key={r.id || r} value={r.id || r}>
                              {tab === "farms" && k === "branch" && r.address
                                ? [r.name, r.address].join(" · ")
                                : r.id
                                  ? display(r)
                                  : r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          name={k}
                          autoComplete={
                            k === "currentPassword"
                              ? "current-password"
                              : k.toLowerCase().endsWith("password")
                                ? "new-password"
                                : undefined
                          }
                          defaultValue={
                            modal.a === "edit"
                              ? (modal.row[k] ?? "")
                              : undefined
                          }
                          placeholder={
                            tab === "farms" && k === "location"
                              ? "Select a branch or enter the farm location"
                              : undefined
                          }
                          required={x === k}
                          type={
                            numbers.includes(k)
                              ? "number"
                              : [
                                    "day",
                                    "registered",
                                    "expiry",
                                    "manufactured",
                                  ].includes(k)
                                ? "date"
                                : k.toLowerCase().endsWith("password")
                                  ? "password"
                                  : "text"
                          }
                          step="0.001"
                        />
                      )}
                    </label>
                  );
                })}
                {alertBox}
                <button type="submit" disabled={busy}>
                  {modal.a === "generate"
                    ? "Reset Password"
                    : modal.a === "reveal"
                      ? "Show Password"
                      : "Confirm " + modal.a}
                </button>
                <button type="button" onClick={() => show(null)}>
                  Close
                </button>
              </form>
            </dialog>
          )
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
import { QRCodeSVG } from "qrcode.react";
