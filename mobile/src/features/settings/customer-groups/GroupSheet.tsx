import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { groupSettings as copy } from "@shared/copy/settings";
import type { CustomerGroup } from "@shared/api/types";
import {
  useCreateCustomerGroup,
  useDeleteCustomerGroup,
  useUpdateCustomerGroup,
} from "@shared/api/hooks/use-business";
import { useBusinessContext } from "@shared/business/business-context";
import {
  formValuesToGroupInput,
  groupFormSchema,
  groupToFormValues,
  type GroupFormValues as V,
} from "@shared/settings/group-form";
import { useVocabulary } from "@shared/vocabulary";
import { Button, Sheet, Text } from "~/ui";
import {
  applyApiErrors,
  confirmAction,
  confirmDiscard,
  FormRootError,
  FormSwitch,
  FormTextField,
  useSaveFeedback,
  useUnsavedChangesGuard,
} from "~/ui/form";
import { space } from "~/ui/tokens";

/**
 * Add or edit a customer group (the website's GroupDialog): name, description, restricted, and active for an existing
 * group. Editing also offers deleting it; a group in use is deactivated instead (the server decides).
 */
export function GroupSheet({
  group,
  nextSort,
  onClose,
}: {
  group: CustomerGroup | null;
  nextSort: number;
  onClose: () => void;
}) {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const create = useCreateCustomerGroup(business.id);
  const update = useUpdateCustomerGroup(business.id);
  const remove = useDeleteCustomerGroup(business.id);
  const feedback = useSaveFeedback();
  const form = useForm<V>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: groupToFormValues(group),
  });
  const { isDirty, isSubmitting } = form.formState;
  const { leave } = useUnsavedChangesGuard(isDirty);

  const close = async () => {
    if (isDirty && !(await confirmDiscard())) return;
    onClose();
  };

  const submit = form.handleSubmit(async (values) => {
    const input = formValuesToGroupInput(values, group?.sortOrder ?? nextSort);
    try {
      if (group) await update.mutateAsync({ id: group.id, input });
      else await create.mutateAsync(input);
      feedback.saved(group ? copy.form.saved : copy.form.created);
      leave(onClose);
    } catch (err) {
      applyApiErrors(form, err);
    }
  });

  const deleteGroup = async () => {
    if (!group) return;
    const ok = await confirmAction({
      title: copy.remove.title(group.name),
      message: copy.remove.body(v("bookings")),
      confirmLabel: copy.remove.confirm,
      destructive: true,
    });
    if (!ok) return;
    if (await feedback.run(() => remove.mutateAsync(group.id), copy.remove.done)) leave(onClose);
  };

  return (
    <Sheet
      visible
      onClose={() => void close()}
      title={group ? copy.form.editTitle(group.name) : copy.form.newTitle}
      testID="group-sheet"
      footer={
        <Button
          testID="group-save"
          label={group ? copy.form.save : copy.form.create}
          fullWidth
          loading={isSubmitting}
          onPress={() => void submit()}
        />
      }
    >
      <Text tone="muted">{copy.form.body(v("customers"))}</Text>
      <FormTextField
        control={form.control}
        name="name"
        label={copy.form.name}
        testID="group-name"
        placeholder={copy.form.namePlaceholder}
        autoFocus={!group}
        returnKeyType="next"
        onSubmitEditing={() => form.setFocus("description")}
      />
      <FormTextField
        control={form.control}
        name="description"
        label={`${copy.form.description} (optional)`}
        testID="group-description"
        hint={copy.form.descriptionHelp}
        multiline
        numberOfLines={2}
        textAlignVertical="top"
      />
      <FormSwitch
        control={form.control}
        name="restricted"
        label={copy.form.ownHours}
        description={copy.form.ownHoursHelp}
        testID="group-restricted"
      />
      {group ? (
        <FormSwitch control={form.control} name="isActive" label={copy.form.on} testID="group-active" />
      ) : null}
      <FormRootError control={form.control} />
      {group ? (
        <View style={styles.delete}>
          <Button
            testID="group-delete"
            variant="destructive"
            icon={Trash2}
            label={copy.remove.confirm}
            loading={remove.isPending}
            onPress={() => void deleteGroup()}
          />
          <Text variant="footnote" tone="subtle">
            {copy.remove.body(v("bookings"))}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ delete: { marginTop: space[4], gap: space[2] } });
