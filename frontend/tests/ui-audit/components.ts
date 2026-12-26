import type { Page } from "@playwright/test";

/** One component of the design system, as the gallery at /dev/ui shows it. */
export type AuditedComponent = {
  /** Its `data-component` in the gallery (`Specimen`), or the file it comes from for one that opens over the page. */
  id: string;
  /** Opens it, for one that isn't on the page until asked for; then what to capture. */
  open?: { trigger: string; target: string; hover?: boolean };
};

const inPage = [
  "action-button",
  "avatar",
  "badge",
  "booking-status-badge",
  "button",
  "calendar",
  "card",
  "checkbox",
  "color-picker",
  "combobox",
  "date-picker",
  "empty-state",
  "error-state",
  "example-preview",
  "field",
  "form",
  "icon-button",
  "infinite-footer",
  "input",
  "kbd",
  "meter",
  "money-input",
  "notice",
  "number-input",
  "page-header",
  "payment-status-badge",
  "property-list",
  "radio-cards",
  "radio-group",
  "scroll-area",
  "search-input",
  "segmented-control",
  "select",
  "skeleton",
  "stat-card",
  "swatch-group",
  "switch",
  "table",
  "tabs",
  "time-input",
];

const DIALOG = "[role=dialog]";

export const COMPONENTS: AuditedComponent[] = [
  ...inPage.map((id) => ({ id })),
  { id: "dialog", open: { trigger: "Open dialog", target: DIALOG } },
  { id: "confirm-dialog", open: { trigger: "Cancel booking…", target: "[role=alertdialog]" } },
  { id: "form-dialog", open: { trigger: "Open form dialog", target: DIALOG } },
  { id: "sheet", open: { trigger: "Open sheet", target: DIALOG } },
  { id: "drawer", open: { trigger: "Open drawer", target: DIALOG } },
  { id: "responsive-panel", open: { trigger: "Open panel", target: DIALOG } },
  { id: "popover", open: { trigger: "Popover", target: DIALOG } },
  { id: "dropdown-menu", open: { trigger: "Dropdown", target: "[role=menu]" } },
  { id: "command", open: { trigger: "Command menu", target: DIALOG } },
  { id: "toast", open: { trigger: "Success", target: "[data-sonner-toast]" } },
  {
    id: "tooltip",
    open: { trigger: "Hover for tooltip", target: "[data-radix-popper-content-wrapper]", hover: true },
  },
];

/** Brings the component on screen and returns the selector of what to capture. */
export async function show(page: Page, component: AuditedComponent): Promise<string> {
  const { open } = component;
  if (!open) return `[data-component="${component.id}"]`;
  const trigger = page.getByRole("button", { name: open.trigger, exact: true });
  await trigger.scrollIntoViewIfNeeded();
  if (open.hover) await trigger.hover();
  else await trigger.click();
  await page.locator(open.target).first().waitFor();
  return open.target;
}
