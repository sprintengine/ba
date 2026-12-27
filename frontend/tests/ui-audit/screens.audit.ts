import { test } from "@playwright/test";
import { signInAs } from "../e2e/dashboard-helpers";
import { fitPage, record, scrollThrough, settle } from "./capture";
import { pathOf, SCREENS } from "./screens";

for (const screen of SCREENS) {
  test(`${screen.id}: ${screen.title}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      // A 404 for a script or style means the server runs another build than the one on disk.
      if (r.status() >= 500 || (r.status() === 404 && r.url().includes("/_next/static/")))
        errors.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: testInfo.project.use.colorScheme ?? "light",
    });
    if (screen.as) await signInAs(page, screen.as);
    const start = Date.now();
    await page.goto(pathOf(screen));
    await page.locator("h1, h2, [role=dialog]").first().waitFor({ state: "attached", timeout: 20_000 });
    const readyMs = Date.now() - start;
    if (screen.open) await screen.open(page);
    await settle(page);
    if (!screen.overlay) {
      await scrollThrough(page);
      // The website sizes its first section to the window, so there the window stays as it is.
      if (screen.area !== "Website") await fitPage(page);
    }
    const { id, area, title } = screen;
    await record(page, testInfo, { kind: "screen", id, area, title, readyMs, errors }, (file) =>
      page.screenshot({ path: file, fullPage: screen.area === "Website", animations: "disabled" }),
    );
  });
}
