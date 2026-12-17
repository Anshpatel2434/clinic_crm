import { Role } from "./types";

// Who can see what. Callers only ever see their own leads; money and clinical
// detail is kept to the people who need it. Switching role in the header
// re-renders the whole app through these rules.

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  manager: "Manager",
  caller: "Caller",
  counsellor: "Counsellor",
  frontdesk: "Front desk",
};

export const ROLE_BLURB: Record<Role, string> = {
  admin: "Everything, including money, users and the activity log",
  manager: "All enquiries, campaign spend and team reports",
  caller: "Only the enquiries assigned to them",
  counsellor: "Enquiries at counselling stage and patient records",
  frontdesk: "Today's appointments and patient contact details",
};

export type Permission =
  | "view.dashboard"
  | "view.enquiries.all"
  | "view.enquiries.own"
  | "view.pipeline"
  | "view.whatsapp"
  | "view.appointments"
  | "view.patients"
  | "view.campaigns"
  | "view.reports"
  | "view.integrations"
  | "view.team"
  | "view.activity"
  | "view.cycles"
  | "see.spend"
  | "see.clinical"
  | "do.export"
  | "do.assign"
  | "do.logcall"
  | "do.counsel"
  | "do.bookappt"
  | "do.markvisit"
  | "do.changestage"
  | "do.cycle";

const MATRIX: Record<Role, Permission[]> = {
  admin: [
    "view.dashboard", "view.enquiries.all", "view.pipeline", "view.whatsapp",
    "view.appointments", "view.patients", "view.campaigns", "view.reports",
    "view.integrations", "view.team", "view.activity",
    "see.spend", "see.clinical", "do.export", "do.assign", "do.logcall",
    "do.counsel", "do.bookappt", "do.markvisit", "do.changestage",
    "view.cycles",
    "do.cycle",
  ],
  manager: [
    "view.dashboard", "view.enquiries.all", "view.pipeline", "view.whatsapp",
    "view.appointments", "view.patients", "view.campaigns", "view.reports",
    "view.integrations", "view.activity",
    "see.spend", "see.clinical", "do.export", "do.assign", "do.logcall",
    "do.bookappt", "do.changestage",
    "view.cycles",
    "do.cycle",
  ],
  caller: [
    "view.dashboard", "view.enquiries.own", "view.pipeline", "view.whatsapp",
    "view.appointments",
    "do.logcall", "do.bookappt", "do.changestage",
  ],
  counsellor: [
    "view.dashboard", "view.enquiries.all", "view.pipeline", "view.whatsapp",
    "view.appointments", "view.patients",
    "see.clinical", "do.counsel", "do.bookappt", "do.changestage", "do.logcall",
    "view.cycles",
  ],
  frontdesk: [
    "view.dashboard", "view.appointments", "view.patients", "view.whatsapp",
    "do.markvisit", "do.bookappt",
  ],
};

export function can(role: Role, p: Permission) {
  return MATRIX[role].includes(p);
}

export const ALL_PERMISSIONS: { key: Permission; label: string; group: string }[] = [
  { key: "view.enquiries.all", label: "See all enquiries", group: "Enquiries" },
  { key: "view.enquiries.own", label: "See only their own enquiries", group: "Enquiries" },
  { key: "do.assign", label: "Assign enquiries to staff", group: "Enquiries" },
  { key: "do.logcall", label: "Log calls", group: "Enquiries" },
  { key: "do.changestage", label: "Move enquiries between stages", group: "Enquiries" },
  { key: "do.counsel", label: "Record pre-counselling", group: "Clinical" },
  { key: "see.clinical", label: "See clinical details", group: "Clinical" },
  { key: "do.bookappt", label: "Book appointments", group: "Clinic" },
  { key: "do.markvisit", label: "Mark arrivals and no-shows", group: "Clinic" },
  { key: "view.campaigns", label: "See campaign results", group: "Management" },
  { key: "see.spend", label: "See ad spend and cost figures", group: "Management" },
  { key: "view.reports", label: "See team reports", group: "Management" },
  { key: "do.export", label: "Export data to Excel", group: "Management" },
  { key: "view.team", label: "Manage users and access", group: "Admin" },
  { key: "view.activity", label: "See the activity log", group: "Admin" },
];
