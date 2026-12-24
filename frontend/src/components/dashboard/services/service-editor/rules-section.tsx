"use client";

import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Lock } from "lucide-react";
import type { CustomerGroup } from "@/lib/api/types";
import { useCustomerGroups } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { serviceForm } from "@/lib/copy/services";
import type { ServiceFormValues as V } from "@/lib/services/service-form";
import { useVocabulary } from "@/lib/vocabulary";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useFieldControlProps, useFieldLabelledBy } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SettingFieldRow, SettingFormRow } from "../../settings/setting-rows";
import { Section } from "./section";

const copy = serviceForm.rules;

export function RulesSection() {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  const groups = useCustomerGroups(business.id);
  const form = useFormContext<V>();
  const allowed = useWatch({ control: form.control, name: "allowedGroupIds" });
  // An inactive group the service already allows still applies, so it's listed (marked) until it's unticked and saved.
  const saved = form.formState.defaultValues?.allowedGroupIds ?? [];
  const shown = (groups.data ?? []).filter(
    (g) => g.isActive || allowed.includes(g.id) || saved.includes(g.id),
  );
  return (
    <Section title={copy.title} rows>
      <SettingFormRow<V, "requiresApproval">
        name="requiresApproval"
        fit
        label={copy.approve}
        help={copy.approveHelp(v("bookings", { title: true }))}
      >
        {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
      </SettingFormRow>
      <SettingFormRow<V, "isPublic"> name="isPublic" fit label={copy.show} help={copy.showHelp}>
        {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
      </SettingFormRow>
      <SettingFormRow<V, "isActive"> name="isActive" fit label={copy.on} help={copy.onHelp}>
        {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
      </SettingFormRow>
      <SettingFormRow<V, "locationType"> name="locationType" label={copy.place}>
        {(field) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="business">{copy.placeBusiness}</SelectItem>
              <SelectItem value="customer">{copy.placeCustomer(v("customer"))}</SelectItem>
              <SelectItem value="online">{copy.placeOnline}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </SettingFormRow>
      {shown.length > 0 && (
        <SettingFieldRow
          stacked
          label={copy.who}
          help={allowed.length === 0 ? copy.whoEveryone : copy.whoSome}
        >
          <AllowedGroups
            groups={shown}
            value={allowed}
            onChange={(ids) => form.setValue("allowedGroupIds", ids, { shouldDirty: true })}
          />
        </SettingFieldRow>
      )}
    </Section>
  );
}

/**
 * The customer-group checkboxes: a group named by the surrounding field's label and help (a `<label for>` can't name
 * it), each checkbox with its own id (the field's id belongs to none of them).
 */
function AllowedGroups({
  groups,
  value,
  onChange,
}: {
  groups: CustomerGroup[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const id = useId();
  const labelledBy = useFieldLabelledBy(false);
  const { "aria-describedby": describedBy } = useFieldControlProps<{ "aria-describedby"?: string }>({});
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="flex flex-col gap-2 rounded-xl border border-border p-3"
    >
      {groups.map((g) => (
        <label key={g.id} className="flex cursor-pointer items-center gap-2.5 text-sm">
          <Checkbox
            id={`${id}-${g.id}`}
            checked={value.includes(g.id)}
            onCheckedChange={(c) => onChange(c ? [...value, g.id] : value.filter((x) => x !== g.id))}
          />
          {g.name}
          {g.restricted && (
            <Badge tone="warning" className="h-5">
              <Lock /> {copy.ownHours}
            </Badge>
          )}
          {!g.isActive && <Badge className="h-5">{copy.groupOff}</Badge>}
        </label>
      ))}
    </div>
  );
}
