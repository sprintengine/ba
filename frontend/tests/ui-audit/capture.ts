import { writeFileSync } from "node:fs";
import path from "node:path";
import type { Page, TestInfo } from "@playwright/test";
import { OUT } from "./fixtures";
import { measure, type Measurements } from "./measure";

export type Result = {
  kind: "screen" | "component";
  id: string;
  area: string;
  title: string;
  /** `desktop-light`, `phone-dark`… */
  view: string;
  shot: string;
  readyMs: number;
  /** Uncaught errors and failed requests while it loaded. */
  errors: string[];
} & Measurements;

/** Waits until what the page shows has stopped changing: no skeletons, no requests, fonts and entrances done. */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page
    .waitForFunction(() => !document.querySelector("main .animate-shimmer"), undefined, { timeout: 5_000 })
    .catch(() => undefined);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const running = document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.race([
      Promise.allSettled(running.map((a) => a.finished)),
      new Promise((done) => setTimeout(done, 1_000)),
    ]);
  });
}

/** Scrolls through the page once, so that whatever loads or appears on scroll is in the screenshot. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight * 0.8) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 60));
    }
    window.scrollTo(0, 0);
  });
}

/** Makes the window as tall as the page, so that bars fixed to its foot are at the foot and not across the middle. */
export async function fitPage(page: Page) {
  const size = page.viewportSize()!;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > size.height) await page.setViewportSize({ ...size, height: Math.min(height, 12_000) });
  await page.waitForTimeout(150);
}

/** Saves the result beside its screenshot. */
export async function record(
  page: Page,
  testInfo: TestInfo,
  about: Pick<Result, "kind" | "id" | "area" | "title" | "readyMs" | "errors">,
  shoot: (file: string) => Promise<unknown>,
  root?: string,
) {
  const view = testInfo.project.name;
  const name = `${about.kind}-${about.id}.${view}`;
  await shoot(path.join(OUT, "shots", `${name}.png`));
  const result: Result = { ...about, view, shot: `shots/${name}.png`, ...(await measure(page, root)) };
  writeFileSync(path.join(OUT, "results", `${name}.json`), JSON.stringify(result, null, 2));
}
