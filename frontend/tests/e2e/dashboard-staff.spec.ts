import { expect, test } from "@playwright/test";
import { STAFF, requireLiveBackend, signInAs, waitForDashboard } from "./dashboard-helpers";
import { addMember, createBusiness, newIdentity } from "./journey-helpers";
import {
  bookingActions,
  bookingStatus,
  cancelBooking,
  newBooking,
  sections,
  timePicker,
} from "@/lib/copy/dashboard";
import { servicesPage, staffPage, weeklyHours } from "@/lib/copy/services";
import { settingsFrame } from "@/lib/copy/settings";
import { dashboardMenu } from "@/lib/copy/shared";
import { websiteEditor } from "@/lib/copy/website";
import { ends, exactly, starts } from "./words";

test.describe("dashboard (staff scoping)", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop flow");

  test.beforeEach(async ({ page }, testInfo) => {
    await requireLiveBackend(page, testInfo);
    await signInAs(page, STAFF);
  });

  test("staff see only their own calendar and no admin areas", async ({ page }) => {
    await page.goto("/dashboard/lumen-physio/calendar");
    await waitForDashboard(page);
    const nav = page.getByRole("navigation", { name: dashboardMenu.label }).first();
    await expect(nav.getByRole("link", { name: sections.calendar })).toBeVisible();
    await expect(nav.getByRole("link", { name: sections.reports })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: sections.settings })).toHaveCount(0);

    // Exactly one resource column: the one linked to this staff member.
    await expect(page.getByRole("group", { name: /casey lane/i }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("group", { name: /treatment room/i })).toHaveCount(0);
  });

  test("staff can view their hours but not add resources or services", async ({ page }) => {
    await page.goto("/dashboard/lumen-physio/resources");
    await waitForDashboard(page);
    await expect(page.getByRole("heading", { name: weeklyHours.title })).toBeVisible({ timeout: 15_000 });
    // Staff can edit their own hours, but can't add or edit resources themselves.
    await expect(
      page.getByRole("button", { name: exactly(staffPage.add("therapist"), staffPage.add("staff member")) }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: exactly(staffPage.edit) })).toHaveCount(0);

    await page.goto("/dashboard/lumen-physio/services");
    await expect(page.getByRole("heading", { name: servicesPage.title })).toBeVisible();
    await expect(page.getByRole("button", { name: servicesPage.add })).toHaveCount(0);
  });

  // A business of its own: on the shared demo calendar, the first free slot is the one other specs book too.
  test("staff can book on their own calendar and cancel it", async ({ page, request }) => {
    const clinic = await createBusiness(request, "physio");
    const therapist = newIdentity("staff", "Quinn Therapist");
    await addMember(request, clinic, therapist, "staff", "Sam Rivers");
    await signInAs(page, therapist);

    await page.goto(`/dashboard/${clinic.slug}/calendar`);
    await waitForDashboard(page);
    await expect(page.getByRole("group", { name: /sam rivers/i }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("group", { name: /robin ashby/i })).toHaveCount(0);
    await page.keyboard.press("n");
    const sheet = page.getByRole("dialog", { name: starts(newBooking.title("appointment")) });
    await sheet.getByRole("button", { name: /follow-up/i }).click();
    const next = sheet.getByRole("button", { name: timePicker.nextFree("") });
    const slots = sheet.getByRole("radiogroup", { name: ends(timePicker.groupLabel("")) }).getByRole("radio");
    await expect(slots.first().or(next)).toBeVisible({ timeout: 15_000 });
    if (await next.isVisible()) await next.click();
    await slots.first().click();
    await sheet.getByRole("combobox", { name: newBooking.customer.find("") }).click();
    await page.getByRole("button", { name: starts(newBooking.customer.addNew("client")) }).click();
    const name = `Quinn Example ${Date.now().toString(36)}`;
    await sheet.getByRole("textbox", { name: newBooking.customer.name, exact: true }).fill(name);
    await sheet.getByRole("button", { name: starts(newBooking.payment.title) }).click();
    await sheet.getByRole("switch", { name: starts(newBooking.payment.email("")) }).click();
    await sheet.getByRole("button", { name: newBooking.footer.create("appointment") }).click();
    await expect(page.getByText(newBooking.created.title("Appointment")).first()).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole("button", { name: newBooking.created.view }).click();
    const drawer = page.getByRole("dialog").filter({ hasText: name });
    await expect(drawer.getByText("Sam Rivers").first()).toBeVisible();
    await drawer.getByRole("button", { name: bookingActions.cancel("appointment") }).click();
    const confirm = page.getByRole("dialog", { name: cancelBooking.title("appointment") });
    await confirm.getByRole("switch").click();
    await confirm
      .getByRole("button", { name: cancelBooking.confirm("appointment") })
      .last()
      .click();
    await expect(drawer.getByText(bookingStatus.cancelled.label).first()).toBeVisible({ timeout: 15_000 });
  });

  test("staff cannot reach the site editor", async ({ page }) => {
    await page.goto("/dashboard/lumen-physio/calendar");
    await waitForDashboard(page);
    const nav = page.getByRole("navigation", { name: dashboardMenu.label }).first();
    await expect(nav.getByRole("link", { name: sections.site, exact: true })).toHaveCount(0);
    await page.goto("/dashboard/lumen-physio/site");
    // Business websites are off (SITES_ENABLED): the page points to Branding instead.
    await expect(page.getByText(websiteEditor.off.title)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: websiteEditor.publish, exact: true })).toHaveCount(0);
  });

  test("settings explain they are for admins", async ({ page }) => {
    await page.goto("/dashboard/lumen-physio/settings/general");
    await expect(page.getByText(settingsFrame.noAccess.title)).toBeVisible({ timeout: 20_000 });
  });
});
