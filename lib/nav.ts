import {
  BarChart3,
  CalendarDays,
  Columns3,
  FileText,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Plug,
  ScrollText,
  Users,
  UserSquare2,
  Activity,
  Baby,
} from "lucide-react";
import { Permission } from "./rbac";

export interface NavItem {
  href: string;
  label: string;
  /** One line explaining the screen — shown in the command menu and tooltips. */
  blurb: string;
  icon: typeof Inbox;
  /** Any one of these permissions lets the item show. */
  need: Permission[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
  /**
   * A group that starts collapsed. The five screens of the daily round are
   * open on arrival; everything else is one click away but out of the way,
   * so the first look is a short story rather than a wall of twelve doors.
   */
  secondary?: boolean;
}

export const NAV: NavGroup[] = [
  {
    title: "Daily work",
    items: [
      { href: "/", label: "Dashboard", blurb: "How the clinic is doing today", icon: LayoutDashboard, need: ["view.dashboard"] },
      { href: "/enquiries", label: "Enquiries", blurb: "Every enquiry from every channel", icon: Inbox, need: ["view.enquiries.all", "view.enquiries.own"] },
      { href: "/pipeline", label: "Pipeline", blurb: "Drag enquiries from first call to treatment", icon: Columns3, need: ["view.pipeline"] },
      { href: "/whatsapp", label: "WhatsApp", blurb: "Shared inbox and the bot", icon: MessageCircle, need: ["view.whatsapp"] },
      { href: "/appointments", label: "Appointments", blurb: "Today's clinic list", icon: CalendarDays, need: ["view.appointments"] },
      { href: "/cycles", label: "Treatment cycles", blurb: "Every cycle running right now", icon: Activity, need: ["view.cycles"] },
    ],
  },
  {
    title: "More",
    secondary: true,
    items: [
      { href: "/patients", label: "Patient records", blurb: "MRD, history, and everything we have said", icon: UserSquare2, need: ["view.patients"] },
      { href: "/campaigns", label: "Campaigns", blurb: "What each Meta ad actually produced", icon: BarChart3, need: ["view.campaigns"] },
      { href: "/reports", label: "Reports", blurb: "Team performance and where enquiries drop off", icon: FileText, need: ["view.reports"] },
      { href: "/outcomes", label: "Outcomes", blurb: "Success rates, by age and by treatment", icon: Baby, need: ["view.cycles"] },
      { href: "/integrations", label: "Connections", blurb: "Where the data comes from", icon: Plug, need: ["view.integrations"] },
      { href: "/team", label: "Team & access", blurb: "Who can see and do what", icon: Users, need: ["view.team"] },
      { href: "/activity", label: "Activity log", blurb: "Every action, with who and when", icon: ScrollText, need: ["view.activity"] },
    ],
  },
];

export const ALL_ITEMS = NAV.flatMap((g) => g.items);

export function findItem(path: string) {
  if (path.startsWith("/enquiries")) return ALL_ITEMS.find((i) => i.href === "/enquiries");
  if (path.startsWith("/patients")) return ALL_ITEMS.find((i) => i.href === "/patients");
  return ALL_ITEMS.find((i) => i.href === path);
}
