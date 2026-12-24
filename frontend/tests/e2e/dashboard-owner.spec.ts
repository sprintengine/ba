import { expect, test } from "@playwright/test";
import { OWNER, requireLiveBackend, signInAs, waitForDashboard } from "./dashboard-helpers";
import { bookingActions, bookingStatus, cancelBooking, newBooking, timePicker } from "@/lib/copy/dashboard";
import { ends, exactly, starts } from "./words";

test.describe("dashboard (owner)", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop flow");

  test.beforeEach(async ({ page }, testInfo) => {
    await requireLiveBackend(page, testInfo);
    await signInAs(page, OWNER);
  });

  test("creates a booking for a new customer, then cancels it from the drawer", async ({ page }) => {
    const name = `Rowan Example ${Date.now().toString(36)}`;
    await page.goto("/dashboard/gleam-car-wash/bookings");
    await waitForDashboard(page);

    await page
      .getByRole("button", { name: newBooking.title("booking") })
      .first()
      .click();
    const sheet = page.getByRole("dialog", { name: newBooking.title("booking") });
    await expect(sheet).toBeVisible();

    // Service without options keeps the flow short.
    await sheet.getByRole("button", { name: /exterior wash/i }).click();

    // First free time within the next week.
    const nextAvailable = sheet.getByRole("button", { name: timePicker.nextFree("") });
    const slots = sheet.getByRole("radiogroup", { name: ends(timePicker.groupLabel("")) }).getByRole("radio");
    await expect(slots.first().or(nextAvailable)).toBeVisible({ timeout: 15_000 });
    if (await nextAvailable.isVisible()) await nextAvailable.click();
    await slots.first().click();

    // New customer inline.
    await sheet.getByRole("combobox", { name: newBooking.customer.find("") }).click();
    await page.getByRole("button", { name: newBooking.customer.addNew("customer") }).click();
    await sheet.getByRole("textbox", { name: newBooking.customer.name, exact: true }).fill(name);
    await sheet
      .getByRole("textbox", { name: starts(newBooking.customer.email) })
      .fill(`${Date.now()}@example.test`);
    await sheet.getByRole("button", { name: starts(newBooking.payment.title) }).click();
    await sheet.getByRole("switch", { name: newBooking.payment.email("customer") }).click();

    await sheet.getByRole("button", { name: newBooking.footer.create("booking") }).click();
    await expect(page.getByText(newBooking.created.title("Booking"))).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: newBooking.created.view }).click();

    const drawer = page.getByRole("dialog").filter({ hasText: name });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(bookingStatus.confirmed.label).first()).toBeVisible();

    await drawer.getByRole("button", { name: bookingActions.cancel("booking") }).click();
    const confirm = page.getByRole("dialog", { name: cancelBooking.title("booking") });
    await confirm.getByRole("switch").click();
    await confirm.getByRole("button", { name: exactly(cancelBooking.confirm("booking")) }).click();
    await expect(page.getByText(cancelBooking.done("Booking"))).toBeVisible({ timeout: 15_000 });
    await expect(drawer.getByText(bookingStatus.cancelled.label).first()).toBeVisible();
  });

  test("calendar shows one column per resource and supports keyboard navigation", async ({ page }) => {
    await page.goto("/dashboard/lumen-physio/calendar?resource=everything");
    await waitForDashboard(page);
    await expect(page.getByRole("group", { name: /treatment room 1/i })).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("w");
    await expect(page).toHaveURL(/view=week/);
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/date=/);
    await page.keyboard.press("t");
    await page.keyboard.press("d");
    await expect(page).not.toHaveURL(/view=week/);
  });
});
