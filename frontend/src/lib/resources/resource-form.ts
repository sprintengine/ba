/**
 * Resource dialog model: zod schema for the form, and conversions between the API `Resource` /
 * `ResourceInput` and form values. Kept free of React so it can be unit-tested.
 */
import * as z from "zod";
import type { Resource, ResourceInput, ResourceKind } from "@/lib/api/types";
import { RESOURCE_KIND_LABEL } from "@/lib/catalog/resources";
import { staffForm } from "@/lib/copy/services";
import { SERVICE_COLORS } from "@/lib/services/service-form";
import { HEX_COLOR } from "@/lib/theme/color";
import { RESOURCE_LIMITS as L } from "@/lib/validation/limits";

/** The type choice in the dialog, in the same words as everywhere else. */
export const RESOURCE_KIND_TITLE: Record<ResourceKind, string> = RESOURCE_KIND_LABEL;

export const RESOURCE_NAME_PLACEHOLDER: Record<ResourceKind, string> = staffForm.namePlaceholder;

/** The "Team member" select's value for an unlinked resource. */
export const NO_MEMBER = "none";

const { errors } = staffForm;

export const resourceFormSchema = z.object({
  name: z.string().trim().min(1, errors.name).max(L.name, errors.lettersMax(L.name)),
  kind: z.enum(["person", "space", "equipment"]),
  description: z.string().max(L.description, errors.lettersMax(L.description)),
  color: z.string().regex(HEX_COLOR),
  capacity: z
    .number({ error: errors.places })
    .int(errors.whole)
    .min(L.capacity.min, errors.atLeast(L.capacity.min))
    .max(L.capacity.max, errors.atMost(L.capacity.max)),
  memberId: z.string(),
  isActive: z.boolean(),
});

export type ResourceFormValues = z.infer<typeof resourceFormSchema>;

/** Form values for `resource`, or a new resource's defaults (the colour cycles with its position). */
export function resourceToFormValues(resource: Resource | null, nextSortOrder: number): ResourceFormValues {
  if (!resource) {
    return {
      name: "",
      kind: "person",
      description: "",
      color: SERVICE_COLORS[nextSortOrder % SERVICE_COLORS.length] ?? SERVICE_COLORS[0],
      capacity: 1,
      memberId: NO_MEMBER,
      isActive: true,
    };
  }
  return {
    name: resource.name,
    kind: resource.kind,
    description: resource.description ?? "",
    color: resource.color,
    capacity: resource.capacity,
    memberId: resource.memberId ?? NO_MEMBER,
    isActive: resource.isActive,
  };
}

export function formValuesToResourceInput(values: ResourceFormValues, sortOrder: number): ResourceInput {
  return {
    name: values.name.trim(),
    kind: values.kind,
    description: values.description.trim() || null,
    color: values.color,
    capacity: values.capacity,
    // Only a person is linked to a team member: a link chosen before switching the type to a room is dropped.
    memberId: values.kind !== "person" || values.memberId === NO_MEMBER ? null : values.memberId,
    isActive: values.isActive,
    sortOrder,
  };
}

/** The colour choices: the palette, plus the resource's own colour first when it isn't one of them. */
export function resourceSwatches(resource: Pick<Resource, "color"> | null): string[] {
  const palette: readonly string[] = SERVICE_COLORS;
  return resource && !palette.includes(resource.color) ? [resource.color, ...palette] : [...palette];
}
