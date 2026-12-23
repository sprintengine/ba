import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { questionSettings as copy } from "@shared/copy/settings";
import type { FormQuestion, Service } from "@shared/api/types";
import { useCreateQuestion, useDeleteQuestion, useUpdateQuestion } from "@shared/api/hooks/use-business";
import { useBusinessContext } from "@shared/business/business-context";
import { QUESTION_KINDS } from "@shared/catalog/questions";
import { renameFieldErrors } from "@shared/settings/api-fields";
import {
  ALL_SERVICES,
  formValuesToQuestionInput,
  KIND_LABEL,
  questionSchema,
  questionToFormValues,
  type QuestionFormValues as V,
} from "@shared/settings/question-form";
import { useVocabulary } from "@shared/vocabulary";
import { Button, Sheet, Text } from "~/ui";
import {
  applyApiErrors,
  confirmAction,
  confirmDiscard,
  FormRootError,
  FormSelect,
  FormSwitch,
  FormTextField,
  useSaveFeedback,
  useUnsavedChangesGuard,
} from "~/ui/form";
import { space } from "~/ui/tokens";

/**
 * Add or edit a booking question (the website's QuestionDialog): the question, a hint, the answer type (choices for a
 * Choice), which service it's asked for, required, sensitive, and active for an existing one. Editing also offers
 * deleting it (the website's row action).
 */
export function QuestionSheet({
  question,
  nextSort,
  defaultService,
  services,
  onClose,
}: {
  question: FormQuestion | null;
  nextSort: number;
  /** A new question's "Ask for" (the filtered service, else all services). */
  defaultService: string;
  services: readonly Service[];
  onClose: () => void;
}) {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const create = useCreateQuestion(business.id);
  const update = useUpdateQuestion(business.id);
  const remove = useDeleteQuestion(business.id);
  const feedback = useSaveFeedback();
  const form = useForm<V>({
    resolver: zodResolver(questionSchema),
    defaultValues: questionToFormValues(question, defaultService),
  });
  const { isDirty, isSubmitting } = form.formState;
  const { leave } = useUnsavedChangesGuard(isDirty);
  const kind = useWatch({ control: form.control, name: "kind" });

  const close = async () => {
    if (isDirty && !(await confirmDiscard())) return;
    onClose();
  };

  const submit = form.handleSubmit(async (values) => {
    const input = formValuesToQuestionInput(values, question?.sortOrder ?? nextSort);
    try {
      if (question) await update.mutateAsync({ id: question.id, input });
      else await create.mutateAsync(input);
      feedback.saved(question ? copy.form.saved : copy.form.created);
      leave(onClose);
    } catch (err) {
      // The choices are typed into `optionsText`; the server names them `options` and `options[i]`.
      applyApiErrors(
        form,
        renameFieldErrors(err, (k) => (/^options(\[|$)/.test(k) ? "optionsText" : k)),
      );
    }
  });

  const deleteQuestion = async () => {
    if (!question) return;
    const ok = await confirmAction({
      title: copy.remove.title,
      message: copy.remove.body(v("bookings")),
      confirmLabel: copy.remove.confirm,
      destructive: true,
    });
    if (!ok) return;
    if (await feedback.run(() => remove.mutateAsync(question.id), copy.remove.done)) leave(onClose);
  };

  return (
    <Sheet
      visible
      onClose={() => void close()}
      title={question ? copy.form.editTitle : copy.form.newTitle}
      testID="question-sheet"
      footer={
        <Button
          testID="question-save"
          label={question ? copy.form.save : copy.form.create}
          fullWidth
          loading={isSubmitting}
          onPress={() => void submit()}
        />
      }
    >
      <Text tone="muted">{copy.form.body}</Text>
      <FormTextField
        control={form.control}
        name="label"
        label={copy.form.question}
        testID="question-label"
        placeholder={copy.form.questionPlaceholder}
        autoFocus={!question}
        returnKeyType="next"
        onSubmitEditing={() => form.setFocus("helpText")}
      />
      <FormTextField
        control={form.control}
        name="helpText"
        label={`${copy.form.hint} (optional)`}
        testID="question-hint"
      />
      <FormSelect
        control={form.control}
        name="kind"
        label={copy.form.kind}
        testID="question-kind"
        options={QUESTION_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
      />
      {kind === "select" ? (
        <FormTextField
          control={form.control}
          name="optionsText"
          label={copy.form.choices}
          testID="question-choices"
          hint={copy.form.choicesHelp}
          placeholder={copy.form.choicesPlaceholder}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      ) : null}
      <FormSelect
        control={form.control}
        name="serviceId"
        label={copy.form.askFor}
        testID="question-service"
        options={[
          { value: ALL_SERVICES, label: copy.allServices },
          ...services.map((s) => ({ value: s.id, label: s.name })),
        ]}
      />
      <FormSwitch
        control={form.control}
        name="required"
        label={copy.form.required}
        testID="question-required"
        description={copy.form.requiredHelp}
      />
      <FormSwitch
        control={form.control}
        name="sensitive"
        label={copy.form.sensitive}
        testID="question-sensitive"
        description={copy.form.sensitiveHelp}
      />
      {question ? (
        <FormSwitch control={form.control} name="isActive" label={copy.form.on} testID="question-active" />
      ) : null}
      <FormRootError control={form.control} />
      {question ? (
        <View style={styles.delete}>
          <Button
            testID="question-delete"
            variant="destructive"
            icon={Trash2}
            label={copy.remove.confirm}
            loading={remove.isPending}
            onPress={() => void deleteQuestion()}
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
