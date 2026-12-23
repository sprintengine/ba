import { colourPicker } from "@/lib/copy/shared";
import {
  sectionForms,
  sectionKinds,
  sectionsTab,
  websiteEditor,
  websiteErrors,
  websiteStyles,
} from "@/lib/copy/website";
import { questionsPart } from "@/lib/copy/setup";
import { containing } from "@/test/containing";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { must } from "@/test/must";
import type { MemberRole, SitePlan } from "@/lib/api/types";
import { renderDashboard, SITES_ON } from "../../test/render";
import { SiteEditorPage } from "../site-editor";
import { fakeSiteApi, siteState, type FakeSite } from "./fake-site-api";

const nav = vi.hoisted(() => ({ params: new URLSearchParams(), replace: vi.fn() }));
const toasts = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: toasts }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: nav.replace }),
  usePathname: () => "/dashboard/lumen-physio/site",
  useSearchParams: () => nav.params,
}));

let api: FakeSite;
beforeEach(() => {
  nav.params = new URLSearchParams();
  nav.replace.mockReset();
  toasts.success.mockReset();
  toasts.error.mockReset();
  api = fakeSiteApi();
});
afterEach(() => vi.unstubAllGlobals());

const renderEditor = (role: MemberRole = "owner") => renderDashboard(<SiteEditorPage />, role, SITES_ON);
const saves = () =>
  api.calls.filter((c) => c.method === "PUT").map((c) => (c.body as { plan: SitePlan }).plan);
const openTab = (tab: string) => (nav.params = new URLSearchParams(`tab=${tab}`));

describe("site editor: access", () => {
  it.each<[MemberRole, boolean]>([
    ["owner", true],
    ["admin", true],
    ["staff", false],
  ])("%s %s", async (role, allowed) => {
    renderEditor(role);
    if (allowed) {
      expect(await screen.findByRole("heading", { name: websiteEditor.title })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: websiteEditor.tabs.design })).toBeInTheDocument();
    } else {
      expect(screen.getByText(websiteEditor.noAccess.title)).toBeInTheDocument();
      expect(api.calls.some((c) => c.path.endsWith("/site"))).toBe(false);
    }
  });
});

describe("site editor: business websites off", () => {
  it("points to Branding instead, without asking for the site", () => {
    renderDashboard(<SiteEditorPage />);
    expect(screen.getByText(websiteEditor.off.title)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: websiteEditor.off.action })).toHaveAttribute(
      "href",
      "/dashboard/lumen-physio/settings/branding",
    );
    expect(api.calls.some((c) => c.path.endsWith("/site"))).toBe(false);
  });
});

describe("site editor: design, save and publish", () => {
  it("shows the published status, then unsaved changes after picking a theme; Save sends the plan", async () => {
    const user = userEvent.setup();
    renderEditor();
    expect(await screen.findByText(websiteEditor.published)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: websiteEditor.save })).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: containing(websiteStyles.bold.name) }));
    expect(screen.getByText(websiteEditor.unsaved)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]?.theme).toBe("bold");
    expect(api.calls.find((c) => c.method === "PUT")!.body).toMatchObject({ baseVersion: 1 });
    expect(await screen.findByText(websiteEditor.notPublished)).toBeInTheDocument();
  });

  it("Publish saves pending changes first, then publishes", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole("radio", { name: containing(websiteStyles.editorial.name) }));
    await user.click(screen.getByRole("button", { name: websiteEditor.publish }));
    await waitFor(() => expect(api.calls.some((c) => c.path.endsWith("/site/publish"))).toBe(true));
    const order = api.calls
      .filter((c) => c.method !== "GET")
      .map((c) => c.path.split("/site").at(-1) || "PUT");
    expect(order).toEqual(["PUT", "/publish"]);
    expect(api.state.published?.theme).toBe("editorial");
    expect(await screen.findByText(websiteEditor.published)).toBeInTheDocument();
  });

  it("sends one save at a time, and holds Publish while it runs", async () => {
    const user = userEvent.setup();
    let release: () => void = () => {};
    const pending = new Promise<void>((r) => (release = r));
    const fake = api.fetch.getMockImplementation()!;
    api.fetch.mockImplementation(async (input, init) => {
      if (init?.method === "PUT") await pending;
      return fake(input, init);
    });
    renderEditor();
    await user.click(await screen.findByRole("radio", { name: containing(websiteStyles.bold.name) }));
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await user.keyboard("{Meta>}s{/Meta}");
    expect(screen.getByRole("button", { name: websiteEditor.publish })).toBeDisabled();
    release();
    await waitFor(() => expect(toasts.success).toHaveBeenCalledTimes(2));
    expect(saves()).toHaveLength(1);
    expect(toasts.error).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: websiteEditor.publish })).toBeEnabled();
  });

  it("after a conflict, loads the other draft and the next save goes on top of it", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole("radio", { name: containing(websiteStyles.bold.name) }));
    // Someone else saved version 2 meanwhile.
    api.state = { ...api.state, draftVersion: 2 };
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() =>
      expect(toasts.error).toHaveBeenCalledWith(expect.stringContaining("Save again to keep your changes")),
    );
    expect(screen.getByText(websiteEditor.unsaved)).toBeInTheDocument();
    await waitFor(() =>
      expect(api.calls.filter((c) => c.method === "GET" && c.path.endsWith("/site"))).toHaveLength(2),
    );

    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(toasts.success).toHaveBeenCalledWith(websiteEditor.saved));
    const puts = api.calls.filter((c) => c.method === "PUT").map((c) => c.body);
    expect(puts).toMatchObject([{ baseVersion: 1 }, { baseVersion: 2 }]);
    expect(api.state.draft.theme).toBe("bold");
  });

  it("has the browser ask before leaving with unsaved changes, until they're saved", async () => {
    const user = userEvent.setup();
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    renderEditor();
    await user.click(await screen.findByRole("radio", { name: containing(websiteStyles.bold.name) }));
    expect(leave()).toBe(true);
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(screen.queryByText(websiteEditor.unsaved)).not.toBeInTheDocument());
    expect(leave()).toBe(false);
  });

  it("Discard returns to the saved draft", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole("radio", { name: containing(websiteStyles.playful.name) }));
    await user.click(screen.getByRole("button", { name: websiteEditor.discard }));
    expect(screen.getByRole("radio", { name: containing(websiteStyles.calm.name) })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByText(websiteEditor.unsaved)).not.toBeInTheDocument();
  });

  it("blocks saving a palette that fails contrast", async () => {
    const user = userEvent.setup();
    renderEditor();
    const hex = await screen.findByRole("textbox", { name: containing(colourPicker.code) });
    await user.clear(hex);
    await user.type(hex, "#ffff00{enter}");
    expect(await screen.findByText(websiteErrors.tooLight)).toBeInTheDocument();
    expect(screen.getByText(websiteEditor.toFix(1))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: websiteEditor.publish })).toBeDisabled();
  });

  it("offers a draft preview link once a draft exists, and a published view", async () => {
    renderEditor();
    expect(await screen.findByRole("link", { name: containing(websiteEditor.viewSite) })).toHaveAttribute(
      "href",
      "/lumen-physio",
    );
    expect(screen.getByRole("link", { name: containing(websiteEditor.previewDraft) })).toHaveAttribute(
      "href",
      "/lumen-physio?site=draft",
    );
  });
});

describe("site editor: sections", () => {
  beforeEach(() => openTab("sections"));

  it("lists sections in order and reorders with the menu", async () => {
    const user = userEvent.setup();
    renderEditor();
    const list = await screen.findByRole("list", { name: websiteEditor.tabs.sections });
    const labels = () =>
      within(list)
        .getAllByRole("button", {
          name: new RegExp(
            `^(${Object.values(sectionKinds)
              .map((k) => k.name)
              .join("|")})(?! options)`,
          ),
        })
        .map((b) => b.textContent);
    expect(labels()[0]).toMatch(new RegExp(`^${sectionKinds.hero.name}`));
    await user.click(within(list).getByRole("button", { name: sectionsTab.options(sectionKinds.faq.name) }));
    await user.click(screen.getByRole("menuitem", { name: containing(sectionsTab.moveUp) }));
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]?.sections.map((s) => s.id)).toEqual([
      "hero",
      "services",
      "about",
      "team",
      "faq",
      "testimonials",
      "hours",
      "gallery",
      "cta",
      "contact",
    ]);
  });

  it("hides and shows a section", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(
      await screen.findByRole("switch", { name: sectionsTab.hide(sectionKinds.testimonials.name) }),
    );
    expect(
      screen.getByRole("switch", { name: sectionsTab.show(sectionKinds.testimonials.name) }),
    ).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]?.sections.find((s) => s.id === "testimonials")?.enabled).toBe(false);
  });

  it("edits content live and validates it with the section schema", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${sectionKinds.hero.name}(?! options)`),
        expanded: false,
      }),
    );
    const headline = screen.getByRole("textbox", { name: /^Heading/ });
    await user.clear(headline);
    expect(await screen.findByText(websiteErrors.empty)).toBeInTheDocument();
    expect(screen.getAllByText(websiteEditor.toFix(1))).toHaveLength(2); // page header and the section row
    expect(screen.getByRole("button", { name: websiteEditor.save })).toBeDisabled();

    await user.type(headline, "A".repeat(91));
    expect(await screen.findByText(websiteErrors.tooLong(90))).toBeInTheDocument();
    await user.clear(headline);
    await user.type(headline, "New headline");
    await waitFor(() => expect(screen.getByRole("button", { name: websiteEditor.save })).toBeEnabled());
    // The live preview follows.
    expect(within(screen.getByTestId("site-preview")).getByRole("heading", { level: 1 })).toHaveTextContent(
      "New headline",
    );

    await user.clear(screen.getByRole("textbox", { name: containing(sectionForms.hero.above) }));
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(saves()).toHaveLength(1));
    const hero = must(saves()[0]?.sections[0], "the saved hero");
    expect(hero.content).toMatchObject({ headline: "New headline", eyebrow: null });
  });

  it("adds FAQ questions with the list editor", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${sectionKinds.faq.name}(?! options)`),
        expanded: false,
      }),
    );
    await user.click(screen.getByRole("button", { name: questionsPart.add }));
    await user.type(
      screen.getAllByRole("textbox", { name: containing(sectionForms.questions.question) }).at(-1)!,
      "Is there parking?",
    );
    await user.type(
      screen.getAllByRole("textbox", { name: containing(sectionForms.questions.answer) }).at(-1)!,
      "Yes, behind the building.",
    );
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(saves()).toHaveLength(1));
    const faq = must(
      saves()[0]?.sections.find((s) => s.id === "faq"),
      "the saved FAQ",
    );
    expect(faq.content).toMatchObject({
      items: expect.arrayContaining([{ question: "Is there parking?", answer: "Yes, behind the building." }]),
    });
  });

  it("adds a section from the menu and blocks a second hero", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole("button", { name: sectionsTab.add }));
    expect(screen.getByRole("menuitem", { name: containing(sectionKinds.hero.name) })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.click(screen.getByRole("menuitem", { name: containing(sectionKinds.cta.name) }));
    expect(await screen.findByText(sectionsTab.count(11, 16))).toBeInTheDocument();
  });

  it("removes a section after confirming", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(
      await screen.findByRole("button", { name: sectionsTab.options(sectionKinds.gallery.name) }),
    );
    await user.click(screen.getByRole("menuitem", { name: containing(sectionsTab.remove) }));
    await user.click(await screen.findByRole("button", { name: sectionsTab.removeConfirm }));
    expect(screen.getByText(sectionsTab.count(9, 16))).toBeInTheDocument();
  });

  it("selects a section by clicking it in the preview", async () => {
    const user = userEvent.setup();
    renderEditor();
    const preview = await screen.findByTestId("site-preview");
    await user.click(within(preview).getByRole("heading", { name: "Questions and answers" }));
    expect(
      screen.getByRole("button", {
        name: new RegExp(`^${sectionKinds.faq.name}(?! options)`),
        expanded: true,
      }),
    ).toBeInTheDocument();
  });

  it("reports a conflict when the draft changed elsewhere", async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole("switch", { name: sectionsTab.hide(sectionKinds.faq.name) }));
    api.state = { ...api.state, draftVersion: 7 };
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    await waitFor(() => expect(toasts.error).toHaveBeenCalledWith(websiteEditor.changedElsewhere));
    expect(screen.getByText(websiteEditor.unsaved)).toBeInTheDocument();
  });
});

describe("site editor: editing while a save is in flight", () => {
  beforeEach(() => openTab("sections"));

  it("keeps what was typed while the draft was saving", async () => {
    const user = userEvent.setup();
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const fakeFetch = api.fetch;
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "PUT") await held;
      return fakeFetch(input, init);
    });
    renderEditor();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${sectionKinds.hero.name}(?! options)`),
        expanded: false,
      }),
    );
    const headline = () => screen.getByRole("textbox", { name: /^Heading/ });
    await user.clear(headline());
    await user.type(headline(), "First");
    await user.click(screen.getByRole("button", { name: websiteEditor.save }));
    // The request is held; the owner carries on typing.
    await user.type(headline(), " and more");
    release();
    await waitFor(() => expect(toasts.success).toHaveBeenCalledWith(websiteEditor.saved));
    expect(saves().at(0)?.sections[0]?.content).toMatchObject({ headline: "First" });
    await waitFor(() => expect(headline()).toHaveValue("First and more"));
    expect(screen.getByText(websiteEditor.unsaved)).toBeInTheDocument();
  });
});

describe("site editor: loading states", () => {
  it("shows a skeleton, then the editor", async () => {
    renderEditor();
    expect(screen.getByLabelText(websiteEditor.loading)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: websiteEditor.title })).toBeInTheDocument();
  });

  it("starts from the default plan when nothing was saved yet", async () => {
    api.state = siteState({ draftVersion: null, published: null, publishedVersion: null, publishedAt: null });
    renderEditor();
    expect(await screen.findByText(websiteEditor.notPublished)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: containing(websiteEditor.previewDraft) }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: websiteEditor.publish })).toBeEnabled();
  });
});
