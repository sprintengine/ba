import { useWatch, type UseFormReturn } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { ArrowRight, Sparkles } from "lucide-react-native";
import { businessPart, describeStep, startStep } from "@shared/copy/setup";
import { errorMessage } from "@shared/api/client";
import { useMe } from "@shared/api/hooks/use-me";
import { useTemplates } from "@shared/api/hooks/use-public";
import { Button, Card, Icon, ListRow, Skeleton, Text, useTheme } from "~/ui";
import { FormScroll, FormTextField } from "~/ui/form";
import { radius, space } from "~/ui/tokens";
import { templateIcon } from "./template-icon";
import { EXAMPLES, type DescribeValues } from "./wizard";

const GENERIC = "generic";

/**
 * The first step (the website's start and describe steps in one screen): name the business and say what it does
 * for an AI draft, or start from a template. Nothing is created until the owner reviews it.
 */
export function DescribeStep({
  form,
  onDraft,
  onPickTemplate,
}: {
  form: UseFormReturn<DescribeValues>;
  onDraft: (values: DescribeValues) => void;
  onPickTemplate: (key: string) => void;
}) {
  const me = useMe();
  const description = useWatch({ control: form.control, name: "description" });
  const firstName = me.data?.user.name?.trim().split(/\s+/)[0];
  const submit = form.handleSubmit(onDraft);

  return (
    <FormScroll testID="onboarding-describe">
      <View style={styles.header}>
        <Text variant="callout" tone="brand" weight="medium">
          {firstName ? startStep.welcomeName(firstName) : startStep.welcome}
        </Text>
        <Text variant="title1">{startStep.title}</Text>
        <Text tone="muted">{startStep.intro}</Text>
      </View>

      <FormTextField
        control={form.control}
        name="name"
        label={businessPart.name}
        hint="You can leave this empty and add it on the next step."
        testID="onboarding-name"
        placeholder={businessPart.namePlaceholder}
        autoComplete="organization"
        textContentType="organizationName"
        returnKeyType="next"
      />
      <FormTextField
        control={form.control}
        name="description"
        label={describeStep.about}
        hint={describeStep.intro}
        testID="onboarding-description"
        placeholder={describeStep.aboutPlaceholder}
        multiline
        numberOfLines={5}
        textAlignVertical="top"
      />
      <View style={styles.examples}>
        <Text variant="footnote" tone="subtle">
          {describeStep.examplesTitle}
        </Text>
        <View style={styles.exampleRow}>
          {EXAMPLES.map((ex) => (
            <Button
              key={ex.label}
              label={ex.label}
              accessibilityLabel={`Use the ${ex.label.toLowerCase()} example`}
              accessibilityState={{ selected: description === ex.text }}
              size="sm"
              variant={description === ex.text ? "primary" : "secondary"}
              testID={`onboarding-example-${ex.label}`}
              onPress={() =>
                form.setValue("description", ex.text, {
                  shouldDirty: true,
                  shouldValidate: form.formState.isSubmitted,
                })
              }
            />
          ))}
        </View>
      </View>
      <FormTextField
        control={form.control}
        name="websiteUrl"
        label={`${describeStep.website} (optional)`}
        hint={describeStep.websiteHelp}
        testID="onboarding-website"
        placeholder={describeStep.websitePlaceholder}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="URL"
      />
      <Button
        testID="onboarding-draft"
        label={describeStep.submit}
        variant="brand"
        size="lg"
        icon={Sparkles}
        fullWidth
        onPress={() => void submit()}
      />

      <Templates onPick={onPickTemplate} />
    </FormScroll>
  );
}

/** "Start from a template": the website's template cards as a list, and a blank setup. */
function Templates({ onPick }: { onPick: (key: string) => void }) {
  const templates = useTemplates();
  const { colors } = useTheme();
  const generic = templates.data?.find((t) => t.key === GENERIC);
  const list = templates.data?.filter((t) => t.key !== GENERIC) ?? [];

  return (
    <View style={styles.templates}>
      <View style={styles.divider}>
        <Text variant="callout" tone="muted" weight="medium">
          {startStep.templates}
        </Text>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
      </View>
      {templates.isPending ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={startStep.loadingTemplates}
          style={styles.loading}
        >
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={64} radius="lg" />
          ))}
        </View>
      ) : templates.isError ? (
        <View style={styles.list}>
          <Text variant="callout" tone="muted">
            {errorMessage(templates.error, startStep.templatesError)} {startStep.templatesErrorHelp}
          </Text>
          <Button
            label={startStep.tryAgain}
            variant="secondary"
            size="sm"
            testID="onboarding-templates-retry"
            onPress={() => void templates.refetch()}
          />
        </View>
      ) : (
        <Card padding={0}>
          {list.map((t) => (
            <ListRow
              key={t.key}
              testID={`onboarding-template-${t.key}`}
              leading={
                <View style={[styles.templateIcon, { backgroundColor: colors.muted }]}>
                  <Icon icon={templateIcon(t.icon)} size={18} color="mutedForeground" />
                </View>
              }
              title={t.name}
              subtitle={t.description}
              onPress={() => onPick(t.key)}
            />
          ))}
          {generic ? (
            <ListRow
              testID={`onboarding-template-${GENERIC}`}
              icon={ArrowRight}
              title={startStep.blank}
              subtitle={startStep.blankHelp}
              onPress={() => onPick(generic.key)}
            />
          ) : null}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[2], paddingTop: space[2] },
  examples: { gap: space[2], marginTop: -space[2] },
  exampleRow: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  templates: { gap: space[3], paddingTop: space[4] },
  divider: { flexDirection: "row", alignItems: "center", gap: space[3] },
  rule: { flex: 1, height: StyleSheet.hairlineWidth },
  list: { gap: space[2], alignItems: "flex-start" },
  loading: { gap: space[2] },
  templateIcon: {
    width: space[10],
    height: space[10],
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
