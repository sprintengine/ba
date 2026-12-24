"use client";

import { errorMessage } from "@/lib/api/client";
import { useMyAgentSettings, useUpdateMyAgentSettings } from "@/lib/api/hooks";
import type { CustomerAutoApprove } from "@/lib/api/types";
import { appChanges } from "@/lib/copy/account";
import { RichText } from "@/components/common/rich-text";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckboxItem } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { MY_APPROVALS_PATH } from "./customer-approvals";

const KINDS: { value: CustomerAutoApprove; label: string; description: string }[] = [
  {
    value: "bookings",
    label: appChanges.bookings,
    description: appChanges.bookingsHelp,
  },
  {
    value: "cancellations",
    label: appChanges.cancellations,
    description: appChanges.cancellationsHelp,
  },
];

/**
 * On the connected apps page (§20.8): what the customer's AI apps may do once the customer says yes in the app,
 * without approving it here too. Nothing by default.
 */
export function AgentSettingsCard() {
  const settings = useMyAgentSettings();
  const update = useUpdateMyAgentSettings();
  const on = new Set(settings.data?.autoApprove ?? []);

  const toggle = (kind: CustomerAutoApprove, checked: boolean) => {
    const next = KINDS.map((k) => k.value).filter((k) => (k === kind ? checked : on.has(k)));
    update.mutate(next, {
      onSuccess: () => toast.success(appChanges.saved),
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <Card variant="panel">
      <CardHeader>
        <CardTitle>{appChanges.title}</CardTitle>
        <CardDescription>
          <RichText
            text={appChanges.intro(MY_APPROVALS_PATH)}
            linkClassName="font-medium underline underline-offset-2"
          />
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!settings.data ? (
          <Skeleton className="h-16" />
        ) : (
          <fieldset className="flex flex-col gap-3" disabled={update.isPending}>
            <legend className="sr-only">{appChanges.label}</legend>
            {KINDS.map((k) => (
              <CheckboxItem
                key={k.value}
                label={k.label}
                description={k.description}
                checked={on.has(k.value)}
                onCheckedChange={(checked) => toggle(k.value, checked === true)}
              />
            ))}
          </fieldset>
        )}
      </CardContent>
    </Card>
  );
}
