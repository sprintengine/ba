/** The service editor's sections and live preview: what each control changes in the saved service. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Business, Service } from "@/lib/api/types";
import { BusinessContextProvider } from "@/lib/business/business-context";
import { sensitive } from "@/lib/copy/dashboard";
import { noticeTimes, paymentChoices, serviceForm } from "@/lib/copy/services";
import { formErrors } from "@/lib/copy/shared";
import { VocabularyProvider } from "@/lib/vocabulary";
import { SERVICE_LIMITS } from "@/lib/validation/limits";
import { expectNoAxeViolations } from "@/test/axe";
import { must } from "@/test/must";
import { TooltipProvider } from "@/components/ui/tooltip";
import { business, me } from "@/components/dashboard/test/render";
import { group, resource } from "@/components/dashboard/resources/__tests__/fake-resources-api";
import { ServiceEditor } from "../service-editor/service-editor";
import { fakeServicesApi, question, service } from "./fake-services-api";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast }));

afterEach(() => {
  vi.unstubAllGlobals();
  toast.success.mockReset();
  toast.error.mockReset();
});

/** Like `renderDashboard`, with a patched business (e.g. payments not connected). */
function open(existing: Service | null = null, patch: Partial<Business> = {}) {
  const onOpenChange = vi.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <BusinessContextProvider value={{ business: { ...business, ...patch }, role: "owner", me }}>
        <VocabularyProvider vocabulary={business.vocabulary}>
          <TooltipProvider>
            <ServiceEditor
              service={existing}
              open
              onOpenChange={onOpenChange}
              categories={[]}
              nextSortOrder={0}
            />
          </TooltipProvider>
        </VocabularyProvider>
      </BusinessContextProvider>
    </QueryClientProvider>,
  );
  const sheet = screen.getByRole("dialog");
  const preview = within(sheet).getByRole("complementary", { name: serviceForm.preview.title("patients") });
  return { sheet, preview, onOpenChange, user: userEvent.setup() };
}

const save = (sheet: HTMLElement) =>
  userEvent.click(within(sheet).getByRole("button", { name: /create service|save changes/i }));
const box = (sheet: HTMLElement, name: string | RegExp) => within(sheet).getByRole("textbox", { name });
const posted = (api: ReturnType<typeof fakeServicesApi>) => api.bodies("POST", "/services")[0] as Service;

describe("Timing", () => {
  it("sets buffers, the start interval, notice and booking window", async () => {
    const api = fakeServicesApi();
    const { sheet, user } = open();
    await user.type(box(sheet, /^Name/), "Wash");
    for (const [name, value] of [
      [serviceForm.timing.gapBefore, "5"],
      [serviceForm.timing.gapAfter, "10"],
      [serviceForm.timing.ahead, "30"],
    ] as const) {
      const input = box(sheet, name);
      await user.clear(input);
      await user.type(input, value);
    }
    await user.click(within(sheet).getByRole("combobox", { name: serviceForm.timing.startEvery }));
    await user.click(await screen.findByRole("option", { name: serviceForm.timing.startEachTime("15 min") }));
    const notice = within(sheet).getByRole("combobox", { name: serviceForm.timing.notice });
    expect(notice).toHaveTextContent(serviceForm.timing.sameAsRules);
    notice.focus();
    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("option", { name: noticeTimes.days(1) }));
    await save(sheet);

    await waitFor(() => expect(api.bodies("POST", "/services")).toHaveLength(1));
    expect(posted(api)).toMatchObject({
      bufferBeforeMinutes: 5,
      bufferAfterMinutes: 10,
      slotIntervalMinutes: 15,
      minNoticeMinutes: 1440,
      maxAdvanceDays: 30,
    });
  });

  it("turns a service into a group session with seats, shown in the preview", async () => {
    const api = fakeServicesApi();
    const { sheet, preview, user } = open();
    await user.type(box(sheet, /^Name/), "Spin class");
    expect(within(sheet).queryByRole("textbox", { name: serviceForm.timing.places })).not.toBeInTheDocument();
    await user.click(within(sheet).getByRole("switch", { name: serviceForm.timing.group }));
    const seats = box(sheet, serviceForm.timing.places);
    expect(seats).toHaveValue("8");
    expect(within(preview).getByText(serviceForm.preview.places(8))).toBeInTheDocument();
    // Emptying the field, then typing a number starting with 1, keeps the group session (and this field) on.
    await user.clear(seats);
    expect(seats).toBeInTheDocument();
    expect(within(sheet).getByRole("switch", { name: serviceForm.timing.group })).toBeChecked();
    await user.type(seats, String(SERVICE_LIMITS.capacity.max + 1));
    await save(sheet);
    expect(seats).toHaveAccessibleDescription(serviceForm.errors.atMost(SERVICE_LIMITS.capacity.max));

    await user.clear(seats);
    await user.type(seats, "12");
    await save(sheet);
    await waitFor(() => expect(api.bodies("POST", "/services")).toHaveLength(1));
    expect(posted(api)).toMatchObject({ capacity: 12 });
  });

  it("uses the business default again when the start interval is set back", async () => {
    fakeServicesApi();
    const { sheet, user } = open(service({ slotIntervalMinutes: 30, minNoticeMinutes: 60 }));
    const interval = within(sheet).getByRole("combobox", { name: serviceForm.timing.startEvery });
    expect(interval).toHaveTextContent("30 min");
    await user.click(interval);
    await user.click(await screen.findByRole("option", { name: serviceForm.timing.startAuto }));
    expect(interval).toHaveTextContent(serviceForm.timing.startAuto);
    await user.click(within(sheet).getByRole("combobox", { name: serviceForm.timing.notice }));
    await user.click(await screen.findByRole("option", { name: serviceForm.timing.sameAsRules }));
    expect(within(sheet).getByRole("combobox", { name: serviceForm.timing.notice })).toHaveTextContent(
      serviceForm.timing.sameAsRules,
    );
  });
});

describe("Price and payment", () => {
  it("asks for a price before taking payment online", async () => {
    const api = fakeServicesApi();
    const { sheet, user } = open();
    await user.type(box(sheet, /^Name/), "Consult");
    await user.click(within(sheet).getByRole("radio", { name: new RegExp(`^${paymentChoices.full.label}`) }));
    await save(sheet);
    expect(box(sheet, /^Price/)).toHaveAccessibleDescription(serviceForm.errors.priceMissing);
    expect(api.bodies("POST", "/services")).toEqual([]);
  });

  it("takes a deposit no larger than the price, and previews it", async () => {
    const api = fakeServicesApi();
    const { sheet, preview, user } = open();
    await user.type(box(sheet, /^Name/), "Colour");
    const modes = within(sheet).getByRole("radiogroup", { name: serviceForm.price.how });
    within(modes).getByRole("radio", { checked: true }).focus();
    // Pay at venue → (left) Deposit online; held, as Radix checks the radio focused while an arrow key is down.
    await user.keyboard("{ArrowLeft>}{/ArrowLeft}");
    expect(
      within(modes).getByRole("radio", { name: new RegExp(`^${paymentChoices.deposit.label}`) }),
    ).toBeChecked();

    await user.clear(box(sheet, /^Price/));
    await user.type(box(sheet, /^Price/), "80");
    await save(sheet);
    const deposit = box(sheet, /^Deposit/);
    expect(deposit).toHaveAccessibleDescription(formErrors.deposit.missing);

    await user.type(deposit, "100");
    await save(sheet);
    expect(deposit).toHaveAccessibleDescription(formErrors.deposit.tooHigh);

    await user.clear(deposit);
    await user.type(deposit, "20");
    expect(within(preview).getByText(serviceForm.preview.deposit("€20"))).toBeInTheDocument();
    expect(within(preview).getByText("€80")).toBeInTheDocument();
    await save(sheet);
    await waitFor(() => expect(api.bodies("POST", "/services")).toHaveLength(1));
    expect(posted(api)).toMatchObject({ paymentMode: "deposit", priceCents: 8000, depositCents: 2000 });
  });

  it("says options have their own prices only once there are options", async () => {
    fakeServicesApi();
    const { sheet, user } = open(service());
    expect(within(sheet).queryByText(serviceForm.price.priceHelp)).not.toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.options.add }));
    expect(within(sheet).getByText(serviceForm.price.priceHelp)).toBeInTheDocument();
  });

  it("hides the price for free services and sends zero", async () => {
    const api = fakeServicesApi();
    const { sheet, preview, user } = open(service({ paymentMode: "at_venue", priceCents: 3000 }));
    expect(within(preview).getByText(serviceForm.preview.inPerson)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("radio", { name: /^Free/ }));
    expect(within(sheet).queryByRole("textbox", { name: /^Price/ })).not.toBeInTheDocument();
    expect(within(preview).getByText("Free")).toBeInTheDocument();
    await save(sheet);
    await waitFor(() => expect(api.bodies("PUT", "/services/s1")).toHaveLength(1));
    expect(api.bodies("PUT", "/services/s1")[0]).toMatchObject({ paymentMode: "free", priceCents: 0 });
  });

  it("warns, with a link, when online payment isn't connected", async () => {
    fakeServicesApi();
    const { sheet } = open(service({ paymentMode: "full" }), { paymentsEnabled: false });
    expect(within(sheet).getByText(serviceForm.price.notConnected)).toBeInTheDocument();
    expect(within(sheet).getByRole("link", { name: serviceForm.price.connect })).toHaveAttribute(
      "href",
      "/dashboard/lumen-physio/settings/payments",
    );
  });
});

describe("Booking rules", () => {
  it("sets approval, visibility, location and the groups that can book", async () => {
    const api = fakeServicesApi({
      groups: [
        group({ id: "g1", name: "Members" }),
        group({ id: "g2", name: "Staff family", restricted: true }),
        group({ id: "g3", name: "Old", isActive: false }),
      ],
    });
    const { sheet, preview, user } = open();
    await user.type(box(sheet, /^Name/), "Clinic");
    await user.click(within(sheet).getByRole("switch", { name: serviceForm.rules.approve }));
    expect(within(preview).getByText(serviceForm.preview.needsApproval)).toBeInTheDocument();
    expect(within(preview).getByText(serviceForm.preview.request)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("switch", { name: serviceForm.rules.show }));
    expect(within(preview).getByText(serviceForm.preview.teamOnly)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("switch", { name: serviceForm.rules.on }));
    expect(within(preview).getByText(serviceForm.preview.off)).toBeInTheDocument();

    await user.click(within(sheet).getByRole("combobox", { name: serviceForm.rules.place }));
    expect(
      await screen.findByRole("option", { name: serviceForm.rules.placeCustomer("patient") }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: serviceForm.rules.placeOnline }));
    expect(within(preview).getByText(serviceForm.preview.online)).toBeInTheDocument();

    const who = await within(sheet).findByRole("group", { name: serviceForm.rules.who });
    expect(who).toHaveAccessibleDescription(/^Everyone/);
    expect(within(who).getAllByRole("checkbox")).toHaveLength(2);
    await user.click(within(who).getByRole("checkbox", { name: /Staff family/ }));
    expect(who).toHaveAccessibleDescription(serviceForm.rules.whoSome);
    await expectNoAxeViolations(document.body);
    await save(sheet);

    await waitFor(() => expect(api.bodies("POST", "/services")).toHaveLength(1));
    expect(posted(api)).toMatchObject({
      requiresApproval: true,
      isPublic: false,
      isActive: false,
      locationType: "online",
      allowedGroupIds: ["g2"],
    });
  });

  it("lists an inactive group the service still allows, marked, so it can be unticked", async () => {
    const api = fakeServicesApi({
      groups: [group({ id: "g1", name: "Members" }), group({ id: "g3", name: "Old", isActive: false })],
    });
    const { sheet, user } = open(service({ allowedGroupIds: ["g3"] }));
    const who = await within(sheet).findByRole("group", { name: serviceForm.rules.who });
    const old = within(who).getByRole("checkbox", { name: /^Old/ });
    expect(old).toBeChecked();
    expect(old.closest("label")).toHaveTextContent(serviceForm.rules.groupOff);
    await user.click(old);
    // Still listed until saved, so it can be ticked again.
    expect(within(who).getByRole("checkbox", { name: /^Old/ })).not.toBeChecked();
    await save(sheet);
    await waitFor(() => expect(api.bodies("PUT", "/services/s1")).toHaveLength(1));
    expect(api.bodies("PUT", "/services/s1")[0]).toMatchObject({ allowedGroupIds: [] });
  });

  it("shows who can book when only inactive groups exist but one is allowed", async () => {
    fakeServicesApi({ groups: [group({ id: "g3", name: "Old", isActive: false })] });
    const { sheet } = open(service({ allowedGroupIds: ["g3"] }));
    const who = await within(sheet).findByRole("group", { name: serviceForm.rules.who });
    expect(within(who).getByRole("checkbox", { name: /^Old/ })).toBeChecked();
  });

  it("unticks a group", async () => {
    const api = fakeServicesApi({ groups: [group({ id: "g1", name: "Members" })] });
    const { sheet, user } = open(service({ allowedGroupIds: ["g1"] }));
    const who = await within(sheet).findByRole("group", { name: serviceForm.rules.who });
    await user.click(within(who).getByRole("checkbox", { name: "Members" }));
    await save(sheet);
    await waitFor(() => expect(api.bodies("PUT", "/services/s1")).toHaveLength(1));
    expect(api.bodies("PUT", "/services/s1")[0]).toMatchObject({ allowedGroupIds: [] });
  });
});

describe("Options and extras", () => {
  it("adds options that start from the service's duration and price, each named and checked", async () => {
    const api = fakeServicesApi();
    const { sheet, preview, user } = open(service({ durationMinutes: 45, priceCents: 5000 }));
    expect(within(sheet).getByText(serviceForm.options.none)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.options.add }));
    await user.click(within(sheet).getByRole("button", { name: serviceForm.options.add }));
    expect(box(sheet, serviceForm.options.lengthOf(1))).toHaveValue("45");
    expect(box(sheet, serviceForm.options.priceOf(2))).toHaveValue("50.00");
    expect(within(preview).getByText("Option 1")).toBeInTheDocument();

    await user.type(box(sheet, serviceForm.options.nameOf(1)), "Short");
    await user.type(box(sheet, serviceForm.options.nameOf(2)), "short");
    await save(sheet);
    expect(box(sheet, serviceForm.options.nameOf(2))).toHaveAccessibleDescription(
      serviceForm.errors.optionSame,
    );

    await user.clear(box(sheet, serviceForm.options.nameOf(2)));
    await save(sheet);
    expect(box(sheet, serviceForm.options.nameOf(2))).toHaveAccessibleDescription(
      serviceForm.errors.optionName,
    );

    await user.type(box(sheet, serviceForm.options.nameOf(2)), "Long");
    const duration = box(sheet, serviceForm.options.lengthOf(2));
    await user.clear(duration);
    await user.type(duration, "90");
    const price = box(sheet, serviceForm.options.priceOf(2));
    await user.clear(price);
    await user.type(price, "80");
    expect(within(preview).getByText("From €50")).toBeInTheDocument();
    expect(within(preview).getByText("45 min – 1 h 30 min")).toBeInTheDocument();
    await save(sheet);

    await waitFor(() => expect(api.bodies("PUT", "/services/s1")).toHaveLength(1));
    expect((api.bodies("PUT", "/services/s1")[0] as Service).options).toEqual([
      { name: "Short", description: null, durationMinutes: 45, priceCents: 5000, sortOrder: 0 },
      { name: "Long", description: null, durationMinutes: 90, priceCents: 8000, sortOrder: 1 },
    ]);
  });

  it("removes an option and stops adding at the backend's limit", async () => {
    const options = Array.from({ length: SERVICE_LIMITS.options }, (_, i) => ({
      id: `o${i}`,
      name: `Option ${i}`,
      description: null,
      durationMinutes: 30,
      priceCents: 1000,
      sortOrder: i,
    }));
    fakeServicesApi();
    const { sheet, user } = open(service({ options }));
    expect(within(sheet).getByRole("button", { name: serviceForm.options.add })).toBeDisabled();
    await user.click(
      within(sheet).getByRole("button", { name: serviceForm.options.remove(SERVICE_LIMITS.options) }),
    );
    expect(within(sheet).getByRole("button", { name: serviceForm.options.add })).toBeEnabled();
  });

  it("adds, checks and removes add-ons, showing them as extras", async () => {
    const api = fakeServicesApi();
    const { sheet, preview, user } = open();
    await user.type(box(sheet, /^Name/), "Wash");
    expect(within(sheet).getByText(serviceForm.extras.none)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.extras.add }));
    await user.click(within(sheet).getByRole("button", { name: serviceForm.extras.add }));
    expect(within(preview).getByText(`+ ${serviceForm.preview.extra(1)}`)).toBeInTheDocument();
    await save(sheet);
    expect(box(sheet, serviceForm.extras.nameOf(1))).toHaveAccessibleDescription(
      serviceForm.errors.extraName,
    );

    await user.type(box(sheet, serviceForm.extras.nameOf(1)), "Wax");
    const extra = box(sheet, serviceForm.extras.minutesOf(1));
    await user.clear(extra);
    await user.type(extra, String(SERVICE_LIMITS.addonExtraMinutes.max + 1));
    await user.clear(box(sheet, serviceForm.extras.priceOf(1)));
    await user.type(box(sheet, serviceForm.extras.priceOf(1)), "12");
    await save(sheet);
    expect(extra).toHaveAccessibleDescription(
      serviceForm.errors.minutesMax(SERVICE_LIMITS.addonExtraMinutes.max),
    );

    await user.clear(extra);
    await user.type(extra, "15");
    expect(within(preview).getByText("+€12")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.extras.remove(2) }));
    await save(sheet);
    await waitFor(() => expect(api.bodies("POST", "/services")).toHaveLength(1));
    expect(posted(api).addons).toEqual([
      { name: "Wax", description: null, extraMinutes: 15, priceCents: 1200, sortOrder: 0 },
    ]);
  });
});

describe("Requirements", () => {
  it("asks for resources first when there are none, and skips inactive ones", async () => {
    fakeServicesApi({ resources: [resource({ id: "r9", name: "Gone", isActive: false })] });
    const { sheet, user } = open();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.needs.addFirst }));
    expect(await within(sheet).findByText(serviceForm.needs.noChoices("therapists"))).toBeInTheDocument();
    expect(within(sheet).queryByRole("button", { name: "Gone" })).not.toBeInTheDocument();
  });

  it("lists an inactive resource a requirement still names, marked, so it can be taken off", async () => {
    const api = fakeServicesApi({
      resources: [
        resource({ id: "r1", name: "Sam Rivers" }),
        resource({ id: "r9", name: "Gone", isActive: false }),
      ],
    });
    const requirement = {
      id: "q1",
      label: "Therapist",
      quantity: 1,
      customerSelectable: false,
      resourceIds: ["r1", "r9"],
      sortOrder: 0,
    };
    const { sheet, user } = open(service({ requirements: [requirement] }));
    const gone = await within(sheet).findByRole("button", { name: /^Gone/ });
    expect(gone).toHaveAttribute("aria-pressed", "true");
    expect(gone).toHaveTextContent(serviceForm.needs.choiceOff);
    await user.click(gone);
    expect(within(sheet).queryByRole("button", { name: /Gone/ })).not.toBeInTheDocument();
    await save(sheet);
    await waitFor(() => expect(api.bodies("PUT", "/services/s1")).toHaveLength(1));
    expect(api.bodies("PUT", "/services/s1")[0]).toMatchObject({ requirements: [{ resourceIds: ["r1"] }] });
  });

  it("toggles a resource off again", async () => {
    fakeServicesApi({ resources: [resource({ id: "r1", name: "Sam Rivers" })] });
    const { sheet, user } = open();
    await user.click(within(sheet).getByRole("button", { name: serviceForm.needs.addFirst }));
    const sam = await within(sheet).findByRole("button", { name: "Sam Rivers" });
    await user.click(sam);
    expect(sam).toHaveAttribute("aria-pressed", "true");
    await user.click(sam);
    expect(sam).toHaveAttribute("aria-pressed", "false");
  });

  it("stops adding at the backend's limit", async () => {
    const requirements = Array.from({ length: SERVICE_LIMITS.requirements }, (_, i) => ({
      id: `q${i}`,
      label: `Need ${i}`,
      quantity: 1,
      customerSelectable: false,
      resourceIds: ["r1"],
      sortOrder: i,
    }));
    fakeServicesApi();
    const { sheet } = open(service({ requirements }));
    expect(within(sheet).getByRole("button", { name: serviceForm.needs.add })).toBeDisabled();
  });
});

describe("Questions", () => {
  it("lists the active questions asked for this service, with a link to manage them", async () => {
    fakeServicesApi({
      questions: [
        question({ id: "q1", label: "Any injuries?", required: true, sensitive: true }),
        question({ id: "q2", label: "Which knee?", serviceId: "s1" }),
        question({ id: "q3", label: "Other service only", serviceId: "s2" }),
        question({ id: "q4", label: "Retired question", isActive: false }),
      ],
    });
    const { sheet } = open(service());
    const items = within(await within(sheet).findByRole("list")).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringMatching(
        new RegExp(
          `^Any injuries\\?${serviceForm.questions.required}.*${sensitive.label}.*${serviceForm.questions.allServices}$`,
        ),
      ),
      `Which knee?${serviceForm.questions.thisService}`,
    ]);
    expect(within(sheet).getByRole("link", { name: serviceForm.questions.manage })).toHaveAttribute(
      "href",
      "/dashboard/lumen-physio/settings/questions",
    );
    await expectNoAxeViolations(document.body);
  });

  it("says when nothing extra is asked, and isn't shown for a new service", async () => {
    fakeServicesApi({ questions: [question({ serviceId: "other" })] });
    const { sheet } = open(service());
    expect(await within(sheet).findByText(serviceForm.questions.none)).toBeInTheDocument();
    expect(
      must(within(sheet).getByRole("heading", { name: serviceForm.questions.title }), "questions heading"),
    ).toBeInTheDocument();
  });

  it("is left out when creating", () => {
    fakeServicesApi();
    const { sheet } = open();
    expect(
      within(sheet).queryByRole("heading", { name: serviceForm.questions.title }),
    ).not.toBeInTheDocument();
  });
});

describe(serviceForm.preview.title("patients"), () => {
  it("shows a placeholder name until one is typed, then the description", async () => {
    fakeServicesApi();
    const { sheet, preview, user } = open();
    expect(within(preview).getByText(serviceForm.preview.noName)).toBeInTheDocument();
    expect(within(preview).getByText("30 min")).toBeInTheDocument();
    expect(within(preview).queryByRole("button")).not.toBeInTheDocument();
    await user.type(box(sheet, /^Name/), "Deep clean");
    await user.type(box(sheet, /^Description/), "Every corner.");
    expect(within(preview).getByText("Deep clean")).toBeInTheDocument();
    expect(within(preview).getByText("Every corner.")).toBeInTheDocument();
  });

  it("shows free options as free", () => {
    fakeServicesApi();
    const { preview } = open(
      service({
        paymentMode: "free",
        priceCents: 0,
        options: [
          { id: "o1", name: "", description: null, durationMinutes: 20, priceCents: 0, sortOrder: 0 },
        ],
        addons: [{ id: "a1", name: "Tea", description: null, extraMinutes: 0, priceCents: 0, sortOrder: 0 }],
      }),
    );
    expect(within(preview).getByText("Option 1")).toBeInTheDocument();
    expect(within(preview).getByText("20 min · Free")).toBeInTheDocument();
    expect(within(preview).getAllByText("Free").length).toBeGreaterThan(1);
  });
});
