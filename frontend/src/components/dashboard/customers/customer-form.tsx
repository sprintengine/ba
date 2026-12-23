"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Customer, CustomerInput } from "@/lib/api/types";
import { useCustomerGroups } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { customerForm as words } from "@/lib/copy/dashboard";
import {
  customerSchema,
  customerToValues,
  valuesToCustomerInput,
  type CustomerFormValues,
} from "@/lib/dashboard/customer-schema";
import { applyApiErrors, Form, FormField, FormRootError, FormSubmit } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

/** Create/edit a customer's contact details, group and notes. */
export function CustomerForm({
  initial,
  submitLabel,
  onSubmit,
  showNotes = true,
  footer,
}: {
  initial?: Customer | null;
  submitLabel: string;
  onSubmit: (input: CustomerInput) => Promise<unknown>;
  showNotes?: boolean;
  footer?: React.ReactNode;
}) {
  const business = useCurrentBusiness();
  const groups = useCustomerGroups(business.id);
  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: customerToValues(initial),
  });
  const activeGroups = (groups.data ?? []).filter((g) => g.isActive || g.id === initial?.groupId);

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        try {
          await onSubmit(valuesToCustomerInput(values));
          form.reset(values);
        } catch (err) {
          applyApiErrors(form, err);
        }
      }}
    >
      <FormField<CustomerFormValues, "name"> name="name" label={words.name} required>
        {(field) => <Input {...field} autoComplete="off" />}
      </FormField>
      <FormField<CustomerFormValues, "email"> name="email" label={words.email} optional>
        {(field) => <Input {...field} type="email" autoComplete="off" />}
      </FormField>
      <FormField<CustomerFormValues, "phone"> name="phone" label={words.phone} optional>
        {(field) => <Input {...field} type="tel" autoComplete="off" />}
      </FormField>
      {activeGroups.length > 0 && (
        <FormField<CustomerFormValues, "groupId"> name="groupId" label={words.group} help={words.groupHelp}>
          {(field) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger ref={field.ref}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{words.noGroup}</SelectItem>
                {activeGroups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.restricted ? words.ownTimesOnly(g.name) : g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      )}
      {showNotes && (
        <FormField<CustomerFormValues, "notes">
          name="notes"
          label={words.notes}
          optional
          help={words.notesHelp}
        >
          {(field) => <Textarea {...field} rows={3} />}
        </FormField>
      )}
      <FormRootError />
      <div className="flex justify-end gap-2">
        {footer}
        <FormSubmit>{submitLabel}</FormSubmit>
      </div>
    </Form>
  );
}
