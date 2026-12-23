"use client";

import type { Service } from "@/lib/api/types";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { newBooking } from "@/lib/copy/dashboard";
import { isPricedService, type NewBookingValues as Values } from "@/lib/dashboard/new-booking";
import { useVocabulary } from "@/lib/vocabulary";
import { FormField } from "@/components/ui/form";
import { RadioCard, RadioCards } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";

const words = newBooking.payment;

/** How it is paid (online only when priced and payments are connected), and the email. */
export function PaymentFields({ service }: { service: Service | undefined }) {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  // Until a service is chosen nothing is ruled out: the default ("In person") shouldn't look selected and disabled.
  const unpriced = !!service && !isPricedService(service);
  return (
    <>
      <FormField<Values, "paymentMode"> name="paymentMode" label={words.label}>
        {(field) => (
          <RadioCards
            value={field.value}
            onValueChange={field.onChange}
            columns={3}
            className="lg:grid-cols-3"
          >
            <RadioCard
              value="collect_online"
              title={words.online.title}
              description={business.paymentsEnabled ? words.online.body : words.online.notConnected}
              disabled={unpriced || !business.paymentsEnabled}
              className="p-3"
            />
            <RadioCard
              value="at_venue"
              title={words.inPerson.title}
              description={words.inPerson.body}
              disabled={unpriced}
              className="p-3"
            />
            <RadioCard value="none" title={words.free.title} description={words.free.body} className="p-3" />
          </RadioCards>
        )}
      </FormField>
      <FormField<Values, "notifyCustomer">
        name="notifyCustomer"
        orientation="horizontal"
        label={words.email(v("customer"))}
        help={words.emailHelp}
      >
        {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
      </FormField>
    </>
  );
}
