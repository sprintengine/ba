import { expect, test } from "@playwright/test";
import { requireLiveBackend, saveSettings, signInAs } from "./dashboard-helpers";
import { createSiteBusiness } from "./site-helpers";
import { serviceStep, stylePicker } from "@/lib/copy/booking";
import { sections } from "@/lib/copy/dashboard";
import { publicOffers } from "@/lib/copy/services";
import { dashboardMenu } from "@/lib/copy/shared";
import { websiteStyles } from "@/lib/copy/website";
import { exactly, starts } from "./words";

/**
 * The production default: no business websites (`SITES_ENABLED` off). `/[slug]` is the booking portal, and its look is
 * the business's colour, logo, cover and style preset, chosen in Settings → Branding.
 */
test.beforeEach(async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await requireLiveBackend(page, testInfo);
});

test("the business link opens the booking portal, with the clinic's deal above the services", async ({
  page,
}) => {
  await page.goto("/lumen-physio?utm_source=e2e");
  await expect(page).toHaveURL(/\/lumen-physio\/book\?utm_source=e2e$/);
  await expect(page.getByRole("heading", { name: serviceStep.title })).toBeVisible({ timeout: 20_000 });
  const deals = page.getByRole("region", { name: exactly(publicOffers.title(1), publicOffers.title(2)) });
  await expect(deals.getByText("Last-minute physio")).toBeVisible();
  await expect(deals.getByText("€15 off")).toBeVisible();
});

test("owner picks a booking page style in Branding and the portal follows; there is no site builder", async ({
  page,
  request,
}) => {
  const { slug, owner } = await createSiteBusiness(request);
  await page.goto(`/${slug}/book`);
  await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "calm", {
    timeout: 20_000,
  });

  await signInAs(page, owner);
  await page.goto(`/dashboard/${slug}/settings/branding`);
  const styles = page.getByRole("radiogroup", { name: stylePicker.bookingPage });
  await expect(styles.getByRole("radio", { name: starts(websiteStyles.calm.name) })).toHaveAttribute(
    "aria-checked",
    "true",
    {
      timeout: 20_000,
    },
  );
  await styles.getByRole("radio", { name: starts(websiteStyles.bold.name) }).click();
  await saveSettings(page);

  const nav = page.getByRole("navigation", { name: dashboardMenu.label }).first();
  await expect(nav.getByRole("link", { name: sections.site, exact: true })).toHaveCount(0);

  await page.goto(`/${slug}/book`);
  await expect(page.locator("[data-theme]").first()).toHaveAttribute("data-theme", "bold", {
    timeout: 20_000,
  });
});
