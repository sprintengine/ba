"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SmsSettings } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/client";
import { useConfirmSmsCard, useSms, useSmsCard, useUpdateSms } from "@/lib/api/hooks";
import { textReminders as copy } from "@/lib/copy/settings";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/ui/money-input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { currentPageUrl, SettingGroup, SettingRow } from "./settings-common";

const DEFAULT_CAP = 2000;
const MIN_CAP = 100;
const MAX_CAP = 100_000;

/**
 * Text reminders (docs/specs/sms.md): the owner adds a card through Stripe Checkout with a monthly cap, then
 * switches texts on or off, raises the cap and sees this month's texts. Hidden while the server can't send texts,
 * unless a card is already saved.
 */
export function TextRemindersCard({ businessId }: { businessId: string }) {
  const sms = useSms(businessId);
  const confirming = useCardReturn(businessId);
  const s = sms.data;
  if (!s || (!s.available && !s.card)) return null;
  return <TextReminders businessId={businessId} s={s} confirming={confirming} />;
}

function TextReminders({
  businessId,
  s,
  confirming,
}: {
  businessId: string;
  s: SmsSettings;
  confirming: boolean;
}) {
  const card = useSmsCard(businessId);
  const update = useUpdateSms(businessId);
  const [cap, setCap] = useState<number | null>(s.capCents || DEFAULT_CAP);
  // The saved cap can change under the input, as when Checkout returns with the cap that the owner chose there. The
  // input follows it, unless the owner is part way through an edit.
  const [savedCap, setSavedCap] = useState(s.capCents);
  if (s.capCents !== savedCap) {
    setSavedCap(s.capCents);
    if (cap === (savedCap || DEFAULT_CAP)) setCap(s.capCents);
  }
  const capOk = cap !== null && cap >= MIN_CAP && cap <= MAX_CAP;
  const price = formatMoney(s.priceCents, "EUR");

  const addCard = async () => {
    if (!capOk) return;
    try {
      const { url } = await card.mutateAsync({ capCents: cap, returnUrl: currentPageUrl() });
      window.location.assign(url);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const save = (patch: Partial<{ enabled: boolean; capCents: number }>) =>
    update.mutate(
      { enabled: s.enabled, capCents: s.capCents, ...patch },
      { onError: (err) => toast.error(errorMessage(err)) },
    );

  const capInput = (
    <MoneyInput
      currency="EUR"
      value={cap}
      onValueChange={setCap}
      aria-label={copy.limit}
      aria-invalid={!capOk}
      className="w-28"
    />
  );
  const cardButton = (label: string, variant: "primary" | "secondary" = "secondary") => (
    <Button variant={variant} loading={card.isPending} disabled={!capOk} onClick={() => void addCard()}>
      {label}
    </Button>
  );

  if (!s.card) {
    return (
      <SettingGroup title={copy.title}>
        <SettingRow action label={copy.send} help={copy.newHelp(price)}>
          <div className="flex items-center gap-2">
            {capInput}
            {cardButton(confirming ? copy.savingCard : copy.addCard, "primary")}
          </div>
        </SettingRow>
      </SettingGroup>
    );
  }

  const cardName = s.card.brand
    ? copy.card(capitalise(s.card.brand), s.card.last4 ?? "····")
    : copy.plainCard(s.card.last4 ?? "····");
  const capChanged = capOk && cap !== s.capCents;
  return (
    <SettingGroup
      title={copy.title}
      action={
        <Button
          variant="ghost"
          size="sm"
          loading={card.isPending}
          disabled={!capOk}
          onClick={() => void addCard()}
        >
          {copy.changeCard}
        </Button>
      }
    >
      {s.paymentFailed && (
        <SettingRow
          action
          label={
            <span className="flex items-center gap-2 text-warning-soft-foreground">
              <CircleAlert className="size-4 shrink-0" />
              {copy.failed.title}
            </span>
          }
          help={copy.failed.help}
        >
          {cardButton(copy.failed.action, "primary")}
        </SettingRow>
      )}
      <SettingRow action label={copy.send} help={copy.help(price, cardName)}>
        <Switch
          checked={s.enabled}
          disabled={update.isPending}
          aria-label={copy.send}
          onCheckedChange={(enabled) => save({ enabled })}
        />
      </SettingRow>
      <SettingRow
        action
        label={copy.thisMonth(
          s.textsThisMonth.toLocaleString("en-IE"),
          s.textsThisMonth === 1,
          formatMoney(s.centsThisMonth, "EUR"),
        )}
        help={copy.limitHelp}
      >
        <div className="flex items-center gap-2">
          {capInput}
          {capChanged && (
            <Button loading={update.isPending} onClick={() => save({ capCents: cap })}>
              {copy.save}
            </Button>
          )}
        </div>
      </SettingRow>
    </SettingGroup>
  );
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Checkout's return to this page (`?texts=success&session_id=...` or `?texts=cancelled`), handled once: the card is
 * saved now rather than when Stripe's webhook arrives. The query is then removed, so a reload doesn't repeat it.
 */
function useCardReturn(businessId: string): boolean {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const confirm = useConfirmSmsCard(businessId);
  const [sessionId] = useState(() => (params.get("texts") === "success" ? params.get("session_id") : null));
  const handled = useRef(false);
  const { mutate } = confirm;
  useEffect(() => {
    if (params.has("texts")) router.replace(pathname);
  }, [params, pathname, router]);
  useEffect(() => {
    if (handled.current || !sessionId) return;
    handled.current = true;
    mutate(sessionId, { onError: (err) => toast.error(errorMessage(err)) });
  }, [sessionId, mutate]);
  return confirm.isPending;
}
