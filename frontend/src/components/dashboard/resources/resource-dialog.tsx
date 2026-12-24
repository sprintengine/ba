"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import type { Resource, TeamMember } from "@/lib/api/types";
import { useCreateResource, useDeleteResource, useUpdateResource } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { RESOURCE_KINDS } from "@/lib/catalog/resources";
import { staffForm as copy } from "@/lib/copy/services";
import {
  formValuesToResourceInput,
  NO_MEMBER,
  RESOURCE_KIND_TITLE,
  RESOURCE_NAME_PLACEHOLDER,
  resourceFormSchema,
  resourceSwatches,
  resourceToFormValues,
  type ResourceFormValues as V,
} from "@/lib/resources/resource-form";
import { useVocabulary } from "@/lib/vocabulary";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { applyApiErrors, FormField, FormRootError } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioCard, RadioCards } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SwatchGroup } from "@/components/ui/swatch-group";
import { Textarea } from "@/components/ui/textarea";
import { SettingFormRow, SettingGroup } from "../settings/setting-rows";
import { toast } from "@/components/ui/toast";
import { withToast } from "@/components/common/with-toast";
import { FormDialog } from "@/components/ui/form-dialog";
import { NumberInput } from "@/components/ui/number-input";

/** Create or edit a resource (admins). */
export function ResourceDialog({
  resource,
  open,
  onOpenChange,
  team,
  nextSortOrder,
  onSaved,
  returnFocusTo,
}: {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo?: HTMLElement | null;
  team: TeamMember[];
  nextSortOrder: number;
  onSaved?: (r: Resource) => void;
}) {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  const create = useCreateResource(business.id);
  const update = useUpdateResource(business.id);
  const remove = useDeleteResource(business.id);
  const form = useForm<V>({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: resourceToFormValues(resource, nextSortOrder),
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const swatches = resourceSwatches(resource);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocusTo={returnFocusTo}
      form={form}
      title={resource ? copy.editTitle(resource.name) : copy.addTitle(v("resource"))}
      description={resource ? undefined : copy.body}
      submitLabel={resource ? copy.save : copy.add}
      footerStart={
        resource ? (
          <ConfirmDialog
            trigger={
              <Button variant="danger-ghost">
                <Trash2 /> {copy.remove.button}
              </Button>
            }
            title={copy.remove.title(resource.name)}
            description={copy.remove.body(v("bookings"))}
            confirmLabel={copy.remove.confirm}
            destructive
            onConfirm={async () => {
              if (await withToast(() => remove.mutateAsync(resource.id), copy.remove.done(resource.name)))
                onOpenChange(false);
            }}
          />
        ) : null
      }
      onSubmit={async (values) => {
        const input = formValuesToResourceInput(values, resource?.sortOrder ?? nextSortOrder);
        try {
          const saved = resource
            ? await update.mutateAsync({ id: resource.id, input })
            : await create.mutateAsync(input);
          toast.success(resource ? copy.saved : copy.added(saved.name));
          onSaved?.(saved);
          onOpenChange(false);
        } catch (err) {
          applyApiErrors(form, err);
        }
      }}
    >
      <FormField<V, "kind"> name="kind" label={copy.kind}>
        {(field) => (
          <RadioCards value={field.value} onValueChange={field.onChange} columns={3}>
            {RESOURCE_KINDS.map((k) => (
              <RadioCard key={k} value={k} title={RESOURCE_KIND_TITLE[k]} className="p-3" />
            ))}
          </RadioCards>
        )}
      </FormField>
      <SettingGroup title={copy.details}>
        <SettingFormRow<V, "name"> name="name" label={copy.name} required>
          {(field) => <Input {...field} autoComplete="off" placeholder={RESOURCE_NAME_PLACEHOLDER[kind]} />}
        </SettingFormRow>
        <SettingFormRow<V, "description">
          name="description"
          label={copy.description}
          optional
          stacked
          help={kind === "person" ? copy.descriptionHelp(v("customers", { title: true })) : undefined}
        >
          {(field) => <Textarea {...field} rows={2} />}
        </SettingFormRow>
        <SettingFormRow<V, "color"> name="color" label={copy.colour} stacked>
          {(field) => (
            <SwatchGroup
              aria-label={copy.colour}
              size="sm"
              className="gap-1.5 [&>button]:ring-offset-surface"
              value={field.value}
              onValueChange={field.onChange}
              swatches={swatches}
            />
          )}
        </SettingFormRow>
      </SettingGroup>
      <SettingGroup title={copy.bookings}>
        {kind === "person" ? (
          <SettingFormRow<V, "memberId"> name="memberId" label={copy.person} help={copy.personHelp}>
            {(field) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_MEMBER}>{copy.nobody}</SelectItem>
                  {team.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.status === "invited" ? copy.invited(m.name || m.email) : m.name || m.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </SettingFormRow>
        ) : (
          <SettingFormRow<V, "capacity"> name="capacity" label={copy.places} help={copy.placesHelp}>
            {(field) => (
              <NumberInput
                mode="decimal"
                value={field.value}
                onValueChange={(n) => field.onChange(n ?? 1)}
                min={1}
              />
            )}
          </SettingFormRow>
        )}
        {resource && (
          <SettingFormRow<V, "isActive"> name="isActive" fit label={copy.on} help={copy.onHelp}>
            {(field) => <Switch checked={field.value} onCheckedChange={field.onChange} />}
          </SettingFormRow>
        )}
      </SettingGroup>
      <FormRootError />
    </FormDialog>
  );
}
