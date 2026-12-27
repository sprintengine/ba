import { test, type Page, type TestInfo } from "@playwright/test";
import { fitPage, record, settle, type Result } from "./capture";
import { COMPONENTS, show, type AuditedComponent } from "./components";

const about = (component: AuditedComponent, readyMs: number, errors: string[]) =>
  ({
    kind: "component",
    id: component.id,
    area: "Component",
    title: component.id,
    readyMs,
    errors,
  }) satisfies Partial<Result>;

/** Opens the gallery; returns how long it took and the errors it throws from then on. */
async function openGallery(page: Page, testInfo: TestInfo) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({
    reducedMotion: "reduce",
    colorScheme: testInfo.project.use.colorScheme ?? "light",
  });
  const start = Date.now();
  await page.goto("/dev/ui");
  await page.locator("[data-component]").first().waitFor();
  return { readyMs: Date.now() - start, errors };
}

// They share a page, so one test captures them all.
test("components on the gallery page", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const { readyMs, errors } = await openGallery(page, testInfo);
  await settle(page);
  await fitPage(page);
  for (const component of COMPONENTS.filter((c) => !c.open)) {
    const root = await show(page, component);
    const box = await page.locator(root).first().boundingBox();
    if (!box) throw new Error(`${component.id} is not in the gallery`);
    // Room round it for focus rings and shadows.
    const x = Math.max(0, box.x - 12);
    const y = Math.max(0, box.y - 12);
    const clip = { x, y, width: box.width + 24, height: box.height + 24 };
    await record(
      page,
      testInfo,
      about(component, readyMs, errors),
      (file) => page.screenshot({ path: file, clip, animations: "disabled" }),
      root,
    );
  }
});

for (const component of COMPONENTS.filter((c) => c.open)) {
  test(`component ${component.id}`, async ({ page, isMobile }, testInfo) => {
    test.skip(isMobile && !!component.open?.hover, "needs a pointer that hovers");
    const { readyMs, errors } = await openGallery(page, testInfo);
    const root = await show(page, component);
    await settle(page);
    await record(
      page,
      testInfo,
      about(component, readyMs, errors),
      (file) => page.screenshot({ path: file, animations: "disabled" }),
      root,
    );
  });
}
