import { actions, fields } from "../../../shared/catalog.js";
export type Step = {
  page: string;
  target: string;
  title: string;
  text: string;
  mode?: "click" | "input" | "select";
  panel?: string;
  form?: string;
};
const pages: Record<string, string> = {
  branches:
    "Create locations before assigning staff. Use a distinct code and enter the address and contact number.",
  roles:
    "Set a role name, space-separated permissions and a scope. Assigned limits a supervisor to their farms.",
  users:
    "Give each employee a unique ID, username, role and temporary password. They change it on first sign-in.",
  categories:
    "Name the type of farm and describe any extra fields your team uses.",
  farms:
    "Choose the branch, supervisor and category. Fill in the owner, location, capacity and registration date. SST assigns the farm number.",
  visits:
    "Choose a farm and visit date. Record observations and any problems you found.",
  activities:
    "Choose a farm, date and batch. Record observations and follow-up work. Save a draft before submitting.",
  suppliers:
    "Register the supplier name and phone before creating a purchase order.",
  items:
    "Choose Feed or Medicine. Enter the item name, category, unit and minimum stock level.",
  orders:
    "Choose the branch, supplier and item. Record the quantity and total purchase amount.",
  lots: "Match the item and supplier to a batch. For medicine enter manufacture and expiry dates. Add stock through receipt or inward.",
  requests:
    "Choose an assigned farm and item. Enter the quantity in the item’s unit and explain the need.",
  vehicles: "Register each vehicle using its registration number.",
  drivers:
    "Enter the driver’s name and contact number before assigning a trip.",
  trips:
    "Link the prepared request to a vehicle and driver. Record transport charges and fuel.",
  ledger:
    "Trace stock by batch, request and movement. Search by reference to follow a delivery or return.",
  expenses:
    "Record an invoice against a supplier and branch. Choose a farm when the expense belongs to it.",
  payments:
    "Choose the approved expense, enter the paid amount and add a payment reference. This register is separate from Accounts.",
  mappings:
    "Map an expense category to a ledger and voucher name for the expense review register.",
  exports:
    "Review staged expense records. Use Accounts for voucher XML downloads.",
  history:
    "Search an activity reference and set a date range to see who changed a record.",
  settings:
    "Store a named setting and its value. Agree the numbering policy before registering farms.",
};
const tips: Record<string, string> = {
  submit: "Submit the checked draft for final recording.",
  receive: "Choose a matching batch to receive the order into stock once.",
  inward: "Enter the amount added to this batch.",
  damage: "Record damaged units to reduce physical stock.",
  approve:
    "Review the quantity or amount first. A partial approval needs a reason.",
  reject: "Explain why the entry cannot proceed.",
  cancel: "Cancel before dispatch to release reserved quantities.",
  prepare: "Prepare the approved stock before arranging transport.",
  dispatch:
    "Enter the quantity leaving the store. A partial shipment leaves the remainder reserved.",
  deliver: "Confirm only the quantity actually received.",
  consume: "Record the quantity used at the farm.",
  return: "Return unused delivered stock to its batch.",
  depart: "Start the trip when the vehicle leaves.",
  confirm: "Complete the trip after delivery is acknowledged.",
  reverse: "Correct an unpaid expense without deleting it.",
  export: "Stage the approved expense using its mapping.",
  reconcile: "Match against external evidence before reconciling.",
  fail: "Flag a failed transfer for review.",
  retry: "Check for duplicates before retrying.",
  archive: "Make the record inactive while retaining history.",
  disable: "Revoke access and active sessions.",
  enable: "Restore access to an inactive user.",
  reset: "Issue a short-lived recovery token only after checking identity.",
  password:
    "Verify your own administrator password before issuing a replacement. The user's sessions will end.",
};
const fieldTips: Record<string, string> = {
  branch: "Select the location responsible for this record.",
  supervisor: "Choose the supervisor responsible for this farm.",
  category: "Choose a configured farm type.",
  farm: "Select a farm you are authorized to manage.",
  item: "Choose the feed or medicine item.",
  quantity: "Enter a positive amount in the item’s unit.",
  reason: "Explain why the farm needs these supplies.",
  kind: "Select the appropriate type.",
  scope: "Choose assigned, branch or organization-wide access.",
  permissions:
    "Use space-separated permissions such as farms.view and visits.create.",
  expiry: "Set the last valid date from the batch label.",
  day: "Choose the date the work took place.",
  observations: "Describe the condition of the farm.",
  supplier: "Choose the supplier linked to the order.",
  amount: "Enter the total amount in the company currency.",
  code: "Enter a unique branch code.",
  registered: "Choose the registration date.",
  batch: "Identify the batch for traceability.",
  minimum: "Set the stock level that triggers a warning.",
};
export function build(
  tabs: string[],
  can: (t: string, a: string) => boolean,
  label: (k: string) => string,
  data: any,
  global: boolean,
) {
  const list: Step[] = [];
  function add(
    page: string,
    target: string,
    title: string,
    text: string,
    mode?: Step["mode"],
    form?: string,
    panel?: string,
  ) {
    list.push({ page, target, title, text, mode, form, panel });
  }
  add(
    "home",
    '[data-guide="welcome"]',
    "Your overview",
    "Start here after signing in. The menu and totals reflect your access.",
  );
  if (tabs.length)
    add(
      "home",
      "[data-card]",
      "Dashboard shortcuts",
      "Each card opens its records. Select a card after the tour to explore the details.",
    );
  add(
    "home",
    '[data-guide="language"]',
    "Language",
    "Switch the navigation labels between English and Tamil here.",
  );
  add(
    "home",
    '[data-guide="help"]',
    "Help whenever you need it",
    "Open Help to replay, resume or focus on your current page.",
  );
  let first = true;
  for (const [page, info] of Object.entries(pages)) {
    if (!tabs.includes(page)) continue;
    const name = label(page);
    add(
      page,
      '[data-nav="' + page + '"]',
      name,
      "Select " + name + " in the menu. " + info,
      "click",
    );
    if (first) {
      add(
        page,
        '[name="search"]',
        "Find records",
        "Type a few letters to practise searching. Use From and Through to narrow the dates.",
        "input",
      );
      add(
        page,
        '[data-guide="filter"]',
        "Apply filters",
        "Select Filter to search. In practice your search is discarded.",
        "click",
      );
      add(
        page,
        '[data-guide="pagination"]',
        "More results",
        "Use Previous and Next below the records to move between pages.",
      );
      first = false;
    }
    if (
      can(page, "create") &&
      !["history", "ledger", "exports"].includes(page)
    ) {
      add(
        page,
        '[data-guide="add"]',
        "Add a record",
        "Select Add record to open the " +
          name +
          " form. Nothing in this practice form is saved.",
        "click",
      );
      const keys = fields[page].replaceAll("?", "").split(" ");
      const detailed = [
        "farms",
        "requests",
        "activities",
        "items",
        "orders",
        "lots",
        "roles",
      ];
      for (const k of detailed.includes(page)
        ? keys.filter((k, i) => !i || fieldTips[k])
        : keys.slice(0, 1)) {
        const isSelect = [
          "branch",
          "farm",
          "supplier",
          "role",
          "supervisor",
          "category",
          "item",
          "kind",
          "scope",
          "request",
          "expense",
        ].includes(k);
        add(
          page,
          'dialog [name="' + k + '"]',
          name + " · " + label(k),
          (fieldTips[k] || info) +
            (isSelect
              ? " Try a selection or choose Next if the list is empty."
              : " Try a practice value or choose Next."),
          isSelect ? "select" : "input",
          "create",
        );
      }
      add(
        page,
        "dialog button[type=submit]",
        "Check before saving",
        "Normally Confirm creates the record. Select it now to discard the practice form safely.",
        "click",
        "create",
      );
    } else
      add(page, '[data-guide="records"] :is(p,thead)', name + " records", info);
    if (page === "users" && data[page]?.length) {
      add(
        page,
        '[title="Workflow"]',
        "User workflow",
        "Open the three dots beside a username to manage access, change passwords or edit the account. Options depend on account status and permissions.",
      );
    } else if (data[page]?.length)
      for (const a of actions[page] || [])
        if (can(page, a))
          add(
            page,
            '[data-action="' + a + '"]',
            label(a),
            tips[a] + " This action is disabled during practice.",
          );
  }
  if (can("finance", "view")) {
    const p = "finance";
    const fin = (
      panel: string,
      target: string,
      title: string,
      text: string,
      mode?: Step["mode"],
      form?: string,
    ) => add(p, target, title, text, mode, form, panel);
    const tab = (panel: string, description: string) =>
      fin(
        panel,
        '[data-panel="' + panel + '"]',
        panel,
        "Select " + panel + ". " + description,
        "click",
      );
    fin(
      "Summary",
      '[data-nav="finance"]',
      "Accounts",
      "Select Accounts to see posted balances and pending work.",
      "click",
    );
    fin(
      "Summary",
      ".books form [name=period]",
      "Financial year filter",
      "Choose a year, branch, farm or date range. Apply updates the summary. Add years in Masters.",
      "select",
    );
    tab("Masters", "Set up your company, year and ledgers here.");
    if (global && can(p, "manage")) {
      for (const [key, title, text] of [
        ["company", "Company", "Enter the exact company name used in Tally."],
        [
          "period",
          "Add a financial year",
          "Select Financial year to practise setting up a year.",
        ],
        [
          "account",
          "General ledgers",
          "Choose a ledger class, parent group and exact Tally name.",
        ],
        [
          "centre",
          "Cost centres",
          "Map each centre to the name used by Tally.",
        ],
        [
          "map",
          "Voucher mapping",
          "Match each voucher type with its external name.",
        ],
        [
          "lock",
          "Year lock",
          "Lock only after reviewing all pending entries. This is permanent.",
        ],
      ]) {
        fin(
          "Masters",
          '[data-fin="' + key + '"]',
          title,
          text,
          key === "period" ? "click" : undefined,
        );
        if (key === "period") {
          for (const [k, t] of [
            ["name", "Enter a name such as 2026–2027."],
            ["starts", "Choose the first day of the year."],
            ["ends", "Choose its last day. Years cannot overlap."],
          ])
            fin(
              "Masters",
              "dialog [name=" + k + "]",
              "Financial year",
              t,
              "input",
              "period",
            );
          fin(
            "Masters",
            "dialog button[type=submit]",
            "Confirm year",
            "Select Confirm to finish practice. No year will be added.",
            "click",
            "period",
          );
        }
      }
    }
    tab("Vouchers", "Review drafts, approval status and posted vouchers.");
    if (can(p, "create")) {
      fin(
        "Vouchers",
        "[data-fin=create]",
        "New voucher",
        "Select New voucher to practise entering a balanced entry.",
        "click",
      );
      for (const [k, t] of [
        ["number", "Enter a unique reference."],
        ["kind", "Choose the transaction type."],
        ["day", "Set the transaction date."],
        ["period", "Choose an open year containing that date."],
        ["branch", "Assign the branch and optionally a farm and centre."],
        ["source", "Link a receipt, expense or completed trip once."],
        ["debit", "Choose the debit ledger."],
        ["credit", "Choose a different credit ledger."],
        ["amount", "One positive amount applies to both sides."],
        [
          "against",
          "Allocate a payment or receipt to its invoice if applicable.",
        ],
        [
          "narration",
          "Explain the transaction. Attach supporting evidence only outside practice.",
        ],
      ])
        fin(
          "Vouchers",
          "dialog [name=" + k + "]",
          "Voucher · " + label(k),
          t,
          ["number", "day", "amount", "narration"].includes(k)
            ? "input"
            : "select",
          "create",
        );
      fin(
        "Vouchers",
        "dialog button[type=submit]",
        "Save a draft",
        "Outside practice, confirm and submit the draft for independent approval. Click here to discard this example.",
        "click",
        "create",
      );
    }
    if (can(p, "approve"))
      fin(
        "Vouchers",
        "[data-panel=Vouchers]",
        "Independent review",
        "Open Details and verify the ledgers and evidence. Only a different user can approve the draft.",
      );
    tab("Reports", "Choose a statement or register to review posted entries.");
    fin(
      "Reports",
      "[aria-label=Report]",
      "Choose a report",
      "Select a report to preview it." +
        (can(p, "export")
          ? " With matching rows you can export Excel or print to PDF."
          : ""),
      "select",
    );
    tab(
      "Tally Prime",
      "Review approved vouchers and transfer status. Export once and verify the import in Tally before confirming.",
    );
    tab(
      "Audit",
      "Check who performed each finance action and review its evidence.",
    );
  }
  return list;
}
export const stepId = (s: Step) =>
  [s.page, s.panel, s.form, s.target].join("|");
