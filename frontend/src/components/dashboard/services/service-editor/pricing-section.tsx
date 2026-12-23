"use client";

import Link from "next/link";
import { useFormContext, useWatch } from "react-hook-form";
import { AlertTriangle, Banknote, CreditCard, Gift, HandCoins } from "lucide-react";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { paymentChoices, serviceForm } from "@/lib/copy/services";
import { PAYMENT_MODE_LABEL, type ServiceFormValues as V } from "@/lib/services/service-form";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { MoneyInput } from "@/components/ui/money-input";
import { RadioCard, RadioCards } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { SettingFormRow } from "../../settings/setting-rows";
import { Section } from "./section";

const copy = serviceForm.price;

export function PricingSection() {
  const business = useCurrentBusiness();
  const form = useFormContext<V>();
  const mode = useWatch({ control: form.control, name: "paymentMode" });
  const online = mode === "full" || mode === "deposit";
  const hasOptions = useWatch({ control: form.control, name: "options" }).length > 0;
  return (
    <Section title={copy.title} description={copy.body} rows>
      <SettingFormRow<V, "paymentMode"> stacked name="paymentMode" label={copy.how}>
        {(field) => (
          <RadioCards value={field.value} onValueChange={field.onChange} columns={2}>
            <RadioCard
              value="full"
              icon={<CreditCard />}
              title={PAYMENT_MODE_LABEL.full}
              description={paymentChoices.full.help}
              className="p-3"
            />
            <RadioCard
              value="deposit"
              icon={<HandCoins />}
              title={PAYMENT_MODE_LABEL.deposit}
              description={paymentChoices.deposit.help}
              className="p-3"
            />
            <RadioCard
              value="at_venue"
              icon={<Banknote />}
              title={PAYMENT_MODE_LABEL.at_venue}
              description={paymentChoices.inPerson.help}
              className="p-3"
            />
            <RadioCard
              value="free"
              icon={<Gift />}
              title={PAYMENT_MODE_LABEL.free}
              description={paymentChoices.free.help}
              className="p-3"
            />
          </RadioCards>
        )}
      </SettingFormRow>
      {mode !== "free" && (
        <SettingFormRow<V, "priceCents">
          name="priceCents"
          label={copy.price}
          help={hasOptions ? copy.priceHelp : undefined}
        >
          {(field) => (
            <MoneyInput
              value={field.value}
              onValueChange={(c) => field.onChange(c ?? 0)}
              currency={business.currency}
            />
          )}
        </SettingFormRow>
      )}
      {mode === "deposit" && (
        <SettingFormRow<V, "depositCents"> name="depositCents" label={copy.deposit} required>
          {(field) => (
            <MoneyInput value={field.value} onValueChange={field.onChange} currency={business.currency} />
          )}
        </SettingFormRow>
      )}
      {online && (
        <SettingFormRow<V, "allowPayAtVenue">
          name="allowPayAtVenue"
          fit
          label={copy.inPerson}
          help={copy.inPersonHelp}
        >
          {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
        </SettingFormRow>
      )}
      {online && !business.paymentsEnabled && (
        <p className="flex items-start gap-2 bg-warning-soft px-4.5 py-3 text-sm text-warning-soft-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {copy.notConnected}{" "}
          <Link
            href={dashboardHref(business.slug, "settings/payments")}
            className="font-medium underline underline-offset-2"
          >
            {copy.connect}
          </Link>
        </p>
      )}
    </Section>
  );
}
