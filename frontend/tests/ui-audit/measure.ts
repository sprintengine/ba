import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** What can be measured of a screen or component; the rest of its score is judged by eye (docs/ui-quality.md). */
export type Measurements = {
  /** WCAG 2.1 A and AA rules it breaks, with how many elements break each. */
  axe: { rule: string; impact: string; count: number; targets: string[] }[];
  /** Pixels it is wider than the screen. */
  overflow: number;
  /** Controls smaller than a comfortable target: 24px with a mouse, unless clear of others (WCAG 2.2 AA), 40px on touch. */
  smallTargets: string[];
  /** Text under 12px. */
  tinyText: string[];
  /** Text cut off with an ellipsis or hidden overflow. */
  cutText: string[];
  /** Distinct size and weight pairs in the visible text: a calm screen has few. */
  textStyles: string[];
  /** Level 1 headings. */
  h1: number;
  /** Solid primary buttons in view. */
  primaryActions: number;
};

/** Measures the page, or only what is inside [root]. */
export async function measure(page: Page, root = "body"): Promise<Measurements> {
  const scan = await new AxeBuilder({ page })
    .include(root)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    // An open menu hides the page from screen readers and keeps the focus to itself; axe only sees the first half.
    .disableRules((await page.locator("[role=menu]").count()) ? ["aria-hidden-focus"] : [])
    .analyze();
  const seen = await page.evaluate(inspect, root);
  return {
    axe: scan.violations.map((v) => ({
      rule: v.id,
      impact: v.impact ?? "unknown",
      count: v.nodes.length,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    })),
    ...seen,
  };
}

/** Runs in the browser. */
function inspect(root: string) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const scopes = [...document.querySelectorAll<HTMLElement>(root)];
  const all = scopes.flatMap((s) => [s, ...s.querySelectorAll<HTMLElement>("*")]);
  const shown = all.filter((el) => {
    const box = el.getBoundingClientRect();
    // Screen-reader text is a clipped 1px box: it isn't on screen.
    return box.width > 1 && box.height > 1 && el.checkVisibility({ opacityProperty: true });
  });
  const name = (el: Element) =>
    (el.getAttribute("aria-label") ?? el.textContent).trim().replace(/\s+/g, " ").slice(0, 60) ||
    el.tagName.toLowerCase();
  const ownText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());

  /** Inside something screen readers skip. An open dialog hides the whole page from them, which is no demo. */
  const inDemo = (el: Element) => {
    const hidden = el.closest("[inert], [aria-hidden=true]");
    return hidden !== null && hidden.parentElement !== document.body;
  };

  const minimum = touch ? 40 : 24;
  const targets = shown.filter((el) =>
    el.matches(
      "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab], [role=radio]",
    ),
  );
  /** Whether a 24px circle on the middle of [el] touches no other target (the spacing exception of WCAG 2.5.8). */
  const clear = (el: HTMLElement) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const [cx, cy] = [x + width / 2, y + height / 2];
    return targets.every((other) => {
      if (other === el || other.contains(el) || el.contains(other)) return true;
      const o = other.getBoundingClientRect();
      const dx = Math.max(o.left - cx, 0, cx - o.right);
      const dy = Math.max(o.top - cy, 0, cy - o.bottom);
      return Math.hypot(dx, dy) >= 12;
    });
  };
  const smallTargets = targets
    // A link inside a sentence is exempt (WCAG 2.5.8), and so is one hidden behind its larger label.
    .filter((el) => !(el.matches("a, button") && getComputedStyle(el).display === "inline"))
    .filter((el) => el.getAttribute("aria-hidden") !== "true" && el.tabIndex >= -1 && !el.closest("[inert]"))
    .filter((el) => {
      let { width, height } = el.getBoundingClientRect();
      // Targets are often extended with a pseudo-element, or by the label around them.
      const after = getComputedStyle(el, "::after");
      const before = getComputedStyle(el, "::before");
      for (const p of [after, before]) {
        if (p.content !== "none" && p.position === "absolute") {
          width = Math.max(width, parseFloat(p.width) || 0);
          height = Math.max(height, parseFloat(p.height) || 0);
        }
      }
      for (const label of (el as HTMLInputElement).labels ?? []) {
        const box = label.getBoundingClientRect();
        width = Math.max(width, box.width);
        height = Math.max(height, box.height);
      }
      if (!touch && clear(el)) return false;
      return width < minimum - 0.5 || height < minimum - 0.5;
    })
    .map((el) => {
      const { width, height } = el.getBoundingClientRect();
      return `${name(el)} (${Math.round(width)}×${Math.round(height)})`;
    });

  const texts = shown.filter(ownText);
  const styles = new Set<string>();
  const tiny: string[] = [];
  const cut: string[] = [];
  for (const el of texts) {
    const css = getComputedStyle(el);
    const size = parseFloat(css.fontSize);
    styles.add(`${Math.round(size * 10) / 10}/${css.fontWeight}`);
    if (size < 12 && !el.closest("[aria-hidden=true]")) tiny.push(`${name(el)} (${size}px)`);
    if (css.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) cut.push(name(el));
  }
  const primary = getComputedStyle(document.documentElement).getPropertyValue("--primary");
  const probe = document.createElement("i");
  probe.style.color = primary;
  document.body.append(probe);
  const ink = getComputedStyle(probe).color;
  probe.remove();
  return {
    overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
    smallTargets: [...new Set(smallTargets)],
    tinyText: [...new Set(tiny)],
    cutText: [...new Set(cut)],
    textStyles: [...styles].sort(),
    // Also one that only screen readers get, but not one inside a demo they skip.
    h1: all.filter((el) => el.tagName === "H1" && el.checkVisibility() && !inDemo(el)).length,
    primaryActions: shown.filter(
      (el) => el.matches("button, a") && getComputedStyle(el).backgroundColor === ink,
    ).length,
  };
}
