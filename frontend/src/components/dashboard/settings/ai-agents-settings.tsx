"use client";

import { Bot } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useUpdateBusiness } from "@/lib/api/hooks";
import type { AgentChangeKind, AiAgentsAccess, UpdateBusiness } from "@/lib/api/types";
import { useBusinessContext } from "@/lib/business/business-context";
import { aiAppSettings as copy } from "@/lib/copy/settings";
import { useVocabulary } from "@/lib/vocabulary";
import { BUSINESS_AI_HELP_PATH, BUSINESS_MCP_PATH, CONNECTED_APPS_PATH } from "@/lib/oauth/app-url";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { LogoMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { RadioGroup, RadioItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { ServerUrlField } from "@/components/oauth/server-url-field";
import {
  SettingFieldRow,
  SettingGroup,
  SettingLink,
  SettingRow,
  SettingsHeader,
  settingsStack,
} from "./settings-common";

/** The symbol belongs on AI: it sits beside this page's title. */
const AI_MARK = <LogoMark className="h-4.5" weight="small" aria-hidden title="" />;

const ACCESS_CHIP: Record<AiAgentsAccess, string> = copy.access.chip;

/** Who may use agents; "Nobody" says Bo carries on where the deployment offers it. */
function accessOptions(
  assistantAvailable: boolean,
): { value: AiAgentsAccess; label: string; description: string }[] {
  return [
    {
      value: "admins",
      label: copy.access.admins,
      description: copy.access.adminsHelp,
    },
    {
      value: "team",
      label: copy.access.team,
      description: copy.access.teamHelp,
    },
    {
      value: "off",
      label: copy.access.off,
      description: assistantAvailable ? copy.access.offHelpWithAssistant : copy.access.offHelp,
    },
  ];
}

/** The kinds of change an owner can let agents make without approval here, in the order they're listed. */
const KINDS: {
  value: AgentChangeKind;
  label: string;
  description: (v: ReturnType<typeof useVocabulary>["v"]) => string;
}[] = [
  {
    value: "records",
    label: copy.approval.records,
    description: (v) => copy.approval.recordsHelp(v("bookings"), v("customers")),
  },
  {
    value: "bookings",
    label: copy.approval.bookings,
    description: (v) => copy.approval.bookingsHelp(v("bookings")),
  },
  {
    value: "time_off",
    label: copy.approval.timeOff,
    description: () => copy.approval.timeOffHelp,
  },
  {
    value: "cancellations",
    label: copy.approval.cancellations,
    description: (v) => copy.approval.cancellationsHelp(v("bookings")),
  },
  {
    value: "settings",
    label: copy.approval.settings,
    description: () => copy.approval.settingsHelp,
  },
];

/**
 * Settings → AI agents (§20.7, §20.8): who may run this business from their own AI apps, which of their changes go
 * ahead without approval here, and how to connect. Only an owner changes the rules; admins see them. Only offered
 * where the deployment serves the business MCP (`aiAgentsAvailable`).
 */
export function AiAgentsSettings() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const update = useUpdateBusiness(business.id);
  const isOwner = business.myRole === "owner";
  const access = business.aiAgentsAccess ?? "admins";
  const auto = new Set(business.aiAgentsAutoApprove ?? []);

  if (!business.aiAgentsAvailable) {
    return (
      <>
        <SettingsHeader segment="ai-agents" lede mark={AI_MARK} />
        <SettingGroup title={copy.unavailable.title}>
          <EmptyState
            headingLevel={4}
            icon={<Bot />}
            title={copy.unavailable.heading}
            description={
              business.assistantAvailable ? copy.unavailable.bodyWithAssistant : copy.unavailable.body
            }
          />
        </SettingGroup>
      </>
    );
  }

  const save = async (patch: UpdateBusiness, message: string) => {
    try {
      await update.mutateAsync(patch);
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const setKind = (kind: AgentChangeKind, on: boolean) => {
    const next = KINDS.map((k) => k.value).filter((k) => (k === kind ? on : auto.has(k)));
    void save({ aiAgentsAutoApprove: next }, on ? copy.approval.turnedOn : copy.approval.turnedOff);
  };

  const ownerOnly = isOwner ? null : <p>{copy.ownerOnly}</p>;

  return (
    <>
      <SettingsHeader segment="ai-agents" lede mark={AI_MARK} />
      <div className={settingsStack}>
        <SettingGroup
          title={copy.access.title}
          description={copy.access.body}
          action={
            <Badge tone={access === "off" ? "neutral" : "success"} dot>
              {ACCESS_CHIP[access]}
            </Badge>
          }
          note={ownerOnly}
        >
          <RadioGroup
            aria-label={copy.access.title}
            value={access}
            disabled={!isOwner || update.isPending}
            onValueChange={(value) =>
              void save({ aiAgentsAccess: value as AiAgentsAccess }, copy.access.saved)
            }
            className="gap-0 divide-y divide-border-subtle"
          >
            {accessOptions(!!business.assistantAvailable).map((a) => (
              <div key={a.value} className="px-4.5 py-3">
                <RadioItem
                  id={`ai-access-${a.value}`}
                  value={a.value}
                  label={a.label}
                  description={a.description}
                  disabled={!isOwner}
                />
              </div>
            ))}
          </RadioGroup>
        </SettingGroup>

        <SettingGroup
          title={copy.approval.title}
          description={copy.approval.body}
          note={
            <>
              <p>{copy.approval.note(v("bookings"))}</p>
              {ownerOnly}
            </>
          }
        >
          {KINDS.map((k) => (
            <SettingFieldRow key={k.value} fit label={k.label} help={k.description(v)}>
              <Switch
                checked={auto.has(k.value)}
                disabled={!isOwner || update.isPending}
                onCheckedChange={(on) => setKind(k.value, on)}
              />
            </SettingFieldRow>
          ))}
        </SettingGroup>

        <SettingGroup title={copy.connect.title}>
          <SettingRow stacked label={copy.connect.address} help={copy.connect.addressHelp}>
            <ServerUrlField path={BUSINESS_MCP_PATH} label={copy.connect.address} />
          </SettingRow>
          <SettingLink external href={BUSINESS_AI_HELP_PATH} label={copy.connect.guide} />
          <SettingLink href={dashboardHref(business.slug, "approvals")} label={copy.connect.requests} />
          <SettingLink href={CONNECTED_APPS_PATH} label={copy.connect.apps} />
        </SettingGroup>
      </div>
    </>
  );
}
