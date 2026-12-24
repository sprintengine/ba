/** The website's AI agents choices (components/dashboard/settings/ai-agents-settings.tsx), in its order and words. */
import { aiAppSettings } from "@shared/copy/settings";
import type { AgentChangeKind, AiAgentsAccess } from "@shared/api/types";
import type { VocabularyKey } from "@shared/vocabulary";

const { access, approval } = aiAppSettings;

type Words = (key: VocabularyKey) => string;

/**
 * The website's `BUSINESS_MCP_PATH` and `CONNECTED_APPS_PATH` (`@shared/oauth/app-url`, which can't be shared: it reads
 * `window` for the origin). The business MCP server on the website's origin, and the app's connected-apps screen.
 */
export const BUSINESS_MCP_PATH = "/mcp/business";
export const CONNECTED_APPS_PATH = "/my/connected-apps";

/** Who may use agents; the "off" text says that Bo carries on where the deployment offers it (`assistantAvailable`). */
export function accessOptions(
  assistantAvailable: boolean,
): { value: AiAgentsAccess; label: string; description: string }[] {
  return [
    {
      value: "admins",
      label: access.admins,
      description: access.adminsHelp,
    },
    {
      value: "team",
      label: access.team,
      description: access.teamHelp,
    },
    {
      value: "off",
      label: access.off,
      description: assistantAvailable ? access.offHelpWithAssistant : access.offHelp,
    },
  ];
}

/** The kinds of change an owner can let agents make without approval here, in the order they're listed. */
export const KINDS: { value: AgentChangeKind; label: string; description: (v: Words) => string }[] = [
  {
    value: "records",
    label: approval.records,
    description: (v) => approval.recordsHelp(v("bookings"), v("customers")),
  },
  {
    value: "bookings",
    label: approval.bookings,
    description: (v) => approval.bookingsHelp(v("bookings")),
  },
  {
    value: "time_off",
    label: approval.timeOff,
    description: () => approval.timeOffHelp,
  },
  {
    value: "cancellations",
    label: approval.cancellations,
    description: (v) => approval.cancellationsHelp(v("bookings")),
  },
  {
    value: "settings",
    label: approval.settings,
    description: () => approval.settingsHelp,
  },
];
