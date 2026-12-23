/**
 * The dashboard's navigation model (architecture §11), without icons: which sections exist, their order, their
 * labels and who may see them. Shared by the website (`components/shells/dashboard-nav.ts` adds the icons) and the
 * mobile app (`mobile/src/shell`), so both show a member the same sections.
 */
import type { Business, MemberRole } from "@/lib/api/types";
import { hasRole } from "@/lib/business/permissions";
import { sections, settingsMenu } from "@/lib/copy/dashboard";
import type { VocabularyKey } from "@/lib/vocabulary";

/** Every primary dashboard section, in sidebar order. */
export type DashboardSectionKey =
  | "overview"
  | "calendar"
  | "bookings"
  | "customers"
  | "services"
  | "offers"
  | "resources"
  | "team"
  | "site"
  | "reports"
  | "settings";

export type DashboardSection = {
  key: DashboardSectionKey;
  /** Path under /dashboard/[slug] ("" = overview). */
  segment: string;
  label: string;
  /** When set, the label comes from the business vocabulary (plural, title case). */
  vocabulary?: VocabularyKey;
  /** Minimum role to see the item. */
  minRole: MemberRole;
  /** Only where business websites are on (`Business.sitesEnabled`). */
  requiresSites?: boolean;
};

/** Primary dashboard navigation (architecture §11). Order = sidebar order. */
export const DASHBOARD_SECTIONS: DashboardSection[] = [
  { key: "overview", segment: "", label: sections.today, minRole: "staff" },
  { key: "calendar", segment: "calendar", label: sections.calendar, minRole: "staff" },
  {
    key: "bookings",
    segment: "bookings",
    label: sections.bookings,
    vocabulary: "bookings",
    minRole: "staff",
  },
  {
    key: "customers",
    segment: "customers",
    label: sections.customers,
    vocabulary: "customers",
    minRole: "staff",
  },
  { key: "services", segment: "services", label: sections.services, minRole: "staff" },
  { key: "offers", segment: "offers", label: sections.offers, minRole: "admin" },
  {
    key: "resources",
    segment: "resources",
    label: sections.resources,
    vocabulary: "resources",
    minRole: "staff",
  },
  { key: "team", segment: "team", label: sections.team, minRole: "staff" },
  { key: "site", segment: "site", label: sections.site, minRole: "admin", requiresSites: true },
  { key: "reports", segment: "reports", label: sections.reports, minRole: "admin" },
  { key: "settings", segment: "settings", label: sections.settings, minRole: "admin" },
];

/** Whether [role] sees [section], given whether the business has websites on. */
export function sectionVisible(
  section: Pick<DashboardSection, "minRole" | "requiresSites">,
  role: MemberRole,
  sitesEnabled: boolean,
): boolean {
  return hasRole(role, section.minRole) && (sitesEnabled || !section.requiresSites);
}

/** The sections [role] may see, without the site builder unless websites are on. */
export function dashboardSectionsFor(role: MemberRole, sitesEnabled: boolean): DashboardSection[] {
  return DASHBOARD_SECTIONS.filter((section) => sectionVisible(section, role, sitesEnabled));
}

/** `v` from `useVocabulary()`. */
type Words = (key: VocabularyKey, options?: { title?: boolean }) => string;
/** Plain copy, or copy that names the business's own nouns. */
type Copy = string | ((v: Words) => string);

export type SettingsNavItem = {
  segment: string;
  label: Copy;
  minRole: MemberRole;
  description: Copy;
  /** Shown only for businesses (or deployments) this holds for; always when absent. */
  shown?: (business: Pick<Business, "aiAgentsAvailable">) => boolean;
};

/** /dashboard/[slug]/settings/* sections. Read the label and description through `settingsNavText`. */
export const SETTINGS_NAV: SettingsNavItem[] = [
  {
    segment: "general",
    label: settingsMenu.general.label,
    minRole: "admin",
    description: settingsMenu.general.description,
  },
  {
    segment: "branding",
    label: settingsMenu.branding.label,
    minRole: "admin",
    description: settingsMenu.branding.description,
  },
  {
    segment: "policies",
    label: (v) => settingsMenu.policies.label(v("booking", { title: true })),
    minRole: "admin",
    description: settingsMenu.policies.description,
  },
  {
    segment: "release-schedules",
    label: settingsMenu.releaseSchedules.label,
    minRole: "admin",
    description: (v) => settingsMenu.releaseSchedules.description(v("customers")),
  },
  {
    segment: "customer-groups",
    label: (v) => settingsMenu.customerGroups.label(v("customer", { title: true })),
    minRole: "admin",
    description: settingsMenu.customerGroups.description,
  },
  {
    segment: "questions",
    label: settingsMenu.questions.label,
    minRole: "admin",
    description: (v) => settingsMenu.questions.description(v("customers")),
  },
  {
    segment: "marketplace",
    label: settingsMenu.marketplace.label,
    minRole: "admin",
    description: (v) => settingsMenu.marketplace.description(v("customers")),
  },
  {
    segment: "ai-agents",
    label: settingsMenu.aiAgents.label,
    minRole: "admin",
    description: settingsMenu.aiAgents.description,
    shown: (b) => b.aiAgentsAvailable === true,
  },
  {
    segment: "payments",
    label: settingsMenu.payments.label,
    minRole: "owner",
    description: settingsMenu.payments.description,
  },
  {
    segment: "billing",
    label: settingsMenu.billing.label,
    minRole: "owner",
    description: settingsMenu.billing.description,
  },
];

/** The settings sections a member with [can] sees for [business]. */
export function visibleSettings(
  business: Pick<Business, "aiAgentsAvailable">,
  can: (role: MemberRole) => boolean,
): SettingsNavItem[] {
  return SETTINGS_NAV.filter((i) => can(i.minRole) && (i.shown?.(business) ?? true));
}

/** A settings section's label and description in the business's words. */
export function settingsNavText(item: SettingsNavItem, v: Words): { label: string; description: string } {
  const text = (copy: Copy) => (typeof copy === "string" ? copy : copy(v));
  return { label: text(item.label), description: text(item.description) };
}

/** The phone tab bar's destinations (the most used pages), in order; "More" opens the full navigation. */
export const TAB_BAR_KEYS: readonly DashboardSectionKey[] = ["overview", "calendar", "bookings", "customers"];

export function dashboardHref(slug: string, segment = "") {
  return segment ? `/dashboard/${slug}/${segment}` : `/dashboard/${slug}`;
}

/** Whether `item` is the current page (or a page under it; the overview only matches itself). */
export function isNavItemActive(item: Pick<DashboardSection, "segment">, slug: string, pathname: string) {
  const href = dashboardHref(slug, item.segment);
  return item.segment === "" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
