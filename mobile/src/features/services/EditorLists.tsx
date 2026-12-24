/** The service editor's lists (the website's options, add-ons and requirements sections). */
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react-native";
import { serviceForm as copy } from "@shared/copy/services";
import { useResources } from "@shared/api/hooks/use-resources";
import { useBusinessContext } from "@shared/business/business-context";
import type { ServiceFormValues as V } from "@shared/services/service-form";
import { SERVICE_LIMITS } from "@shared/validation/limits";
import { useVocabulary } from "@shared/vocabulary";
import { Banner, Button, IconButton, Section, Text } from "~/ui";
import { FormChipGroup, FormMoneyField, FormNumberField, FormSwitch, FormTextField } from "~/ui/form";
import { chooseHint, resourceChipLabel, resourceChoices } from "./editor";
import { FieldError, FieldRow, ItemCard, ItemHeader } from "./editor-fields";

export function OptionsSection() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const { control, getValues } = useFormContext<V>();
  const { fields, append, remove } = useFieldArray({ control, name: "options" });
  return (
    <Section
      title={copy.options.title}
      description={copy.options.body(v("customer"))}
      testID="service-options"
      footer={
        <Button
          size="sm"
          variant="secondary"
          icon={Plus}
          label={copy.options.add}
          testID="service-add-option"
          disabled={fields.length >= SERVICE_LIMITS.options}
          onPress={() =>
            append({
              name: "",
              description: "",
              durationMinutes: getValues("durationMinutes") ?? 30,
              priceCents: getValues("priceCents") ?? 0,
            })
          }
        />
      }
    >
      {fields.length === 0 ? (
        <Text variant="callout" tone="subtle">
          {copy.options.none}
        </Text>
      ) : (
        fields.map((f, i) => (
          <ItemCard key={f.id} testID={`service-option-${i}`}>
            <ItemHeader
              title={copy.preview.option(i + 1)}
              action={
                <IconButton
                  icon={Trash2}
                  color="danger"
                  accessibilityLabel={copy.options.remove(i + 1)}
                  onPress={() => remove(i)}
                  testID={`service-option-${i}-remove`}
                />
              }
            />
            <FormTextField
              control={control}
              name={`options.${i}.name`}
              label="Name"
              placeholder={copy.options.name}
              accessibilityLabel={copy.options.nameOf(i + 1)}
              testID={`service-option-${i}-name`}
            />
            <FieldRow>
              <FormNumberField
                control={control}
                name={`options.${i}.durationMinutes`}
                label={copy.timing.length}
                unit="min"
                unitLabel="minutes"
                testID={`service-option-${i}-duration`}
              />
              <FormMoneyField
                control={control}
                name={`options.${i}.priceCents`}
                label={copy.price.price}
                currency={business.currency}
                locale={business.locale}
                testID={`service-option-${i}-price`}
              />
            </FieldRow>
          </ItemCard>
        ))
      )}
    </Section>
  );
}

export function AddonsSection() {
  const { business } = useBusinessContext();
  const { control } = useFormContext<V>();
  const { fields, append, remove } = useFieldArray({ control, name: "addons" });
  return (
    <Section
      title={copy.extras.title}
      description={copy.extras.body}
      testID="service-addons"
      footer={
        <Button
          size="sm"
          variant="secondary"
          icon={Plus}
          label={copy.extras.add}
          testID="service-add-addon"
          disabled={fields.length >= SERVICE_LIMITS.addons}
          onPress={() => append({ name: "", description: "", extraMinutes: 0, priceCents: 0 })}
        />
      }
    >
      {fields.length === 0 ? (
        <Text variant="callout" tone="subtle">
          {copy.extras.none}
        </Text>
      ) : (
        fields.map((f, i) => (
          <ItemCard key={f.id} testID={`service-addon-${i}`}>
            <ItemHeader
              title={copy.preview.extra(i + 1)}
              action={
                <IconButton
                  icon={Trash2}
                  color="danger"
                  accessibilityLabel={copy.extras.remove(i + 1)}
                  onPress={() => remove(i)}
                  testID={`service-addon-${i}-remove`}
                />
              }
            />
            <FormTextField
              control={control}
              name={`addons.${i}.name`}
              label="Name"
              placeholder={copy.extras.name}
              accessibilityLabel={copy.extras.nameOf(i + 1)}
              testID={`service-addon-${i}-name`}
            />
            <FieldRow>
              <FormNumberField
                control={control}
                name={`addons.${i}.extraMinutes`}
                label="Extra time"
                unit={copy.extras.minutes}
                unitLabel="extra minutes"
                testID={`service-addon-${i}-minutes`}
              />
              <FormMoneyField
                control={control}
                name={`addons.${i}.priceCents`}
                label={copy.price.price}
                currency={business.currency}
                locale={business.locale}
                testID={`service-addon-${i}-price`}
              />
            </FieldRow>
          </ItemCard>
        ))
      )}
    </Section>
  );
}

export function RequirementsSection() {
  const { business } = useBusinessContext();
  const { v } = useVocabulary();
  const resources = useResources(business.id);
  const { control } = useFormContext<V>();
  const { fields, append, remove } = useFieldArray({ control, name: "requirements" });
  const values = useWatch({ control, name: "requirements" });
  return (
    <Section
      title={copy.needs.title}
      description={copy.needs.body(v("resources"))}
      testID="service-requirements"
      footer={
        <Button
          size="sm"
          variant="secondary"
          icon={Plus}
          label={fields.length === 0 ? copy.needs.addFirst : copy.needs.add}
          testID="service-add-requirement"
          disabled={fields.length >= SERVICE_LIMITS.requirements}
          onPress={() => append({ label: "", quantity: 1, customerSelectable: false, resourceIds: [] })}
        />
      }
    >
      {fields.length === 0 ? (
        <Banner tone="warning" testID="service-no-requirements">
          {copy.needs.none}
        </Banner>
      ) : null}
      {fields.map((f, i) => {
        const r = values[i];
        const choices = resourceChoices(resources.data, r?.resourceIds ?? []);
        return (
          <ItemCard key={f.id} testID={`service-requirement-${i}`}>
            <ItemHeader
              title={copy.needs.item(i + 1)}
              action={
                <IconButton
                  icon={Trash2}
                  color="danger"
                  accessibilityLabel={copy.needs.remove(i + 1)}
                  onPress={() => remove(i)}
                  testID={`service-requirement-${i}-remove`}
                />
              }
            />
            <FieldRow>
              <FormTextField
                control={control}
                name={`requirements.${i}.label`}
                label={copy.needs.label}
                placeholder={copy.needs.labelPlaceholder(v("resource", { title: true }))}
                testID={`service-requirement-${i}-label`}
              />
              <FormNumberField
                control={control}
                name={`requirements.${i}.quantity`}
                label={copy.needs.count}
                testID={`service-requirement-${i}-quantity`}
              />
            </FieldRow>
            {choices.length > 0 ? (
              <FormChipGroup
                control={control}
                name={`requirements.${i}.resourceIds`}
                label={copy.needs.choices}
                chips={choices.map((res) => ({ value: res.id, label: resourceChipLabel(res) }))}
                testID={`service-requirement-${i}-resources`}
              />
            ) : (
              <>
                <Text variant="callout" tone="subtle">
                  {copy.needs.noChoices(v("resources"))}
                </Text>
                <FieldError control={control} name={`requirements.${i}.resourceIds`} />
              </>
            )}
            <FormSwitch
              control={control}
              name={`requirements.${i}.customerSelectable`}
              label={copy.needs.letChoose(v("customer"))}
              description={chooseHint(r?.label)}
              testID={`service-requirement-${i}-selectable`}
            />
            <FieldError control={control} name={`requirements.${i}.customerSelectable`} />
          </ItemCard>
        );
      })}
    </Section>
  );
}
