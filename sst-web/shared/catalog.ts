export const fields: Record<string, string> = {
  branches: "code name address phone",
  roles: "name permissions scope",
  users: "employee username role branch? phone?",
  categories: "name fields?",
  farms:
    "branch location name owner phone supervisor category capacity registered notes?",
  activities: "farm day batch? observations issues? followUp? details?",
  visits: "farm day observations issues?",
  suppliers: "name phone",
  items: "kind name categoryName unit minimum",
  orders: "branch supplier item quantity amount",
  lots: "branch item batch expiry? manufactured? cost supplier",
  requests: "farm item quantity reason?",
  vehicles: "registration",
  drivers: "name phone",
  trips: "request vehicle driver charges fuel",
  expenses: "branch farm? supplier invoice categoryName amount",
  payments: "expense amount reference",
  mappings: "name ledger voucher",
  exports: "expense reference",
  ledger: "lot farm? request? movement quantity",
  history: "resource reference action details?",
  settings: "name value",
};
export const links: Record<string, string> = {
  branch: "branches",
  role: "roles",
  supervisor: "users",
  category: "categories",
  farm: "farms",
  supplier: "suppliers",
  item: "items",
  request: "requests",
  vehicle: "vehicles",
  driver: "drivers",
  expense: "expenses",
  lot: "lots",
};
export const numbers = [
  "quantity",
  "amount",
  "minimum",
  "capacity",
  "charges",
  "fuel",
  "cost",
];
export const actions: Record<string, string[]> = {
  activities: ["submit"],
  orders: ["receive"],
  lots: ["inward", "damage"],
  requests: [
    "approve",
    "reject",
    "cancel",
    "prepare",
    "dispatch",
    "deliver",
    "return",
    "consume",
  ],
  trips: ["depart", "confirm"],
  expenses: ["approve", "reject", "reverse", "export"],
  exports: ["reconcile", "fail", "retry"],
  users: ["password", "disable", "enable", "reset"],
};
export const management = ["edit", "delete", "archive"];
// Deliberately exclude allocation, security and stock balance fields.
export const editable: Record<string, string> = {
  branches: "name address phone",
  farms: "name owner phone location capacity notes?",
  categories: "name fields?",
  users: "phone?",
  roles: "name permissions",
  visits: "observations issues?",
  activities: "observations issues? followUp? details?",
  suppliers: "name phone",
  items: "name categoryName minimum",
  orders: "quantity amount",
  requests: "quantity reason?",
  drivers: "name phone",
  vehicles: "registration",
  trips: "charges fuel",
  expenses: "invoice categoryName amount",
  mappings: "ledger voucher",
  settings: "value",
};
export function manageable(t: string, status: string) {
  if (!editable[t]) return false;
  if (t === "activities") return status === "Draft";
  if (["orders", "requests", "trips", "expenses"].includes(t))
    return status === "Pending";
  return status === "Active";
}
