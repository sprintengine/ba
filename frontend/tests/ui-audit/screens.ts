import { expect, type Page } from "@playwright/test";
import { CUSTOMER, OWNER, STAFF } from "../e2e/dashboard-helpers";
import { flow } from "../e2e/journey-helpers";
import { ASSISTANT_NAME } from "@/lib/assistant/constants";
import { timeStep } from "@/lib/copy/booking";
import { checkStep, describeStep, startStep } from "@/lib/copy/setup";
import { fixtures, type Fixtures } from "./fixtures";

/** One screen of the app, or one state of it (a dialog or panel open over it), as the person who sees it. */
export type Screen = {
  /** Names its files and its line in the scores; keep it once scored. */
  id: string;
  area: "Website" | "Booking" | "Account" | "Setup" | "Dashboard" | "Settings";
  title: string;
  path: string | ((f: Fixtures) => string);
  as?: typeof OWNER;
  /** Brings the page to the state to look at. */
  open?: (page: Page) => Promise<unknown>;
  /** The screenshot covers the window rather than the whole page: for something open over it. */
  overlay?: boolean;
};

const DASHBOARD = "/dashboard/lumen-physio";
const SETTINGS = `${DASHBOARD}/settings`;
const NEW_PERSON = { sub: "dev_ui_audit", email: "ui-audit@example.test", name: "Robin Example" };

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name }).filter({ visible: true }).first();
const click = (name: string | RegExp) => (page: Page) => button(page, name).click();
const dialog = async (page: Page) => expect(page.getByRole("dialog").first()).toBeVisible();
const clickOpens = (name: string | RegExp) => async (page: Page) => {
  await button(page, name).click();
  await dialog(page);
};

const website = (id: string, title: string, path: string): Screen => ({ id, area: "Website", title, path });
const owner = (id: string, title: string, path: Screen["path"], more: Partial<Screen> = {}): Screen => ({
  id,
  area: "Dashboard",
  title,
  path,
  as: OWNER,
  ...more,
});
const setting = (segment: string, title: string): Screen => ({
  id: `settings-${segment}`,
  area: "Settings",
  title,
  path: `${SETTINGS}/${segment}`,
  as: OWNER,
});
const customer = (id: string, title: string, path: Screen["path"], more: Partial<Screen> = {}): Screen => ({
  id,
  area: "Account",
  title,
  path,
  as: CUSTOMER,
  ...more,
});
const booking = (id: string, title: string, path: Screen["path"], more: Partial<Screen> = {}): Screen => ({
  id,
  area: "Booking",
  title,
  path,
  ...more,
});

export const SCREENS: Screen[] = [
  website("home", "Home page", "/"),
  website("pricing", "Pricing", "/pricing"),
  website("industry", "Industry page", "/for/physio"),
  website("explore", "Explore", "/explore"),
  website("explore-city", "Explore a city", "/explore/dublin"),
  website("explore-category", "Explore a category", "/explore/dublin/physio"),
  website("help-ai", "Help: AI assistant", "/help/ai-assistant"),
  website("help-agents", "Help: AI agents for business", "/help/ai-agents-for-business"),
  website("privacy", "Privacy", "/legal/privacy"),
  website("terms", "Terms", "/legal/terms"),
  website("not-found", "Page not found", "/for/nothing-here"),
  website("sign-in", "Sign in", "/sign-in"),
  website("sign-up", "Sign up", "/sign-up"),

  booking("book-service", "Choose a service", "/lumen-physio/book"),
  booking("book-group", "Choose a customer group", "/meadowbrook-practice/book"),
  booking("book-options", "Choose options and extras", "/gleam-car-wash/book", {
    open: (page) => flow.service(page, /Full valet/),
  }),
  booking("book-time", "Choose a time", "/gleam-car-wash/book", {
    open: async (page) => {
      await flow.service(page, /Exterior wash/);
      await expect(page.getByRole("group", { name: timeStep.times })).toBeVisible({ timeout: 20_000 });
    },
  }),
  booking("book-details", "Your details", "/gleam-car-wash/book", {
    open: async (page) => {
      await flow.service(page, /Exterior wash/);
      await flow.firstTime(page);
      await expect(page.getByRole("textbox", { name: /name/i }).first()).toBeVisible();
    },
  }),
  booking("book-review", "Check and book", "/gleam-car-wash/book", {
    open: async (page) => {
      await flow.service(page, /Exterior wash/);
      await flow.firstTime(page);
      await flow.details(
        page,
        { email: "riley@example.test", name: "Riley Example" },
        { "Vehicle registration": "261-D-12345" },
      );
      await expect(flow.submit(page)).toBeVisible();
    },
  }),
  booking("manage", "Your booking", (f) => f.managePath),
  booking("manage-to-pay", "Your booking, to pay", (f) => f.heldPath),
  booking("checkout", "Test checkout", (f) => f.checkoutPath),
  booking("manage-unknown", "Booking link that doesn't work", "/manage/not-a-real-link"),
  booking("business-unknown", "Business that doesn't exist", "/no-such-business/book"),
  booking("short-link-unknown", "Text link that doesn't work", "/m/NOPE1234"),

  customer("my-bookings", "My bookings", "/my/bookings"),
  customer("my-bookings-past", "My past bookings", "/my/bookings", {
    open: (page) => page.getByRole("tab", { name: /past/i }).click(),
  }),
  customer("my-bookings-empty", "My bookings, none yet", "/my/bookings", { as: NEW_PERSON }),
  customer("my-reschedule", "Change a booking's time", "/my/bookings", {
    open: clickOpens(/^change the time/i),
    overlay: true,
  }),
  customer("my-approvals", "Requests from my AI apps", "/my/approvals"),
  customer("my-approval", "One request", (f) => f.approvalPath),
  customer("my-notifications", "My notifications", "/my/notifications"),
  customer("my-apps", "Connected apps", "/my/connected-apps"),
  customer("consent", "Allow an AI app", (f) => f.consentPath),
  customer("consent-business", "Allow an AI app for a business", (f) => f.businessConsentPath, { as: OWNER }),
  customer("invitation-invalid", "Invitation that doesn't work", "/invitations/not-a-real-invitation"),

  {
    id: "setup-start",
    area: "Setup",
    title: "Set up: start",
    path: "/onboarding",
    as: NEW_PERSON,
  },
  {
    id: "setup-describe",
    area: "Setup",
    title: "Set up: describe your business",
    path: "/onboarding",
    as: NEW_PERSON,
    open: click(new RegExp(startStep.describe)),
  },
  {
    id: "setup-review",
    area: "Setup",
    title: "Set up: check your business",
    path: "/onboarding",
    as: NEW_PERSON,
    open: async (page) => {
      await button(page, new RegExp(startStep.describe)).click();
      await page
        .getByRole("textbox")
        .first()
        .fill("A two-chair hair salon in Galway. Cuts and colours, Tuesday to Saturday, 9 to 6.");
      await button(page, describeStep.submit).click();
      await expect(page.getByRole("heading", { name: checkStep.title })).toBeVisible({ timeout: 40_000 });
    },
  },

  owner("today", "Today", DASHBOARD),
  owner("today-staff", "Today, as staff", DASHBOARD, { as: STAFF }),
  owner("calendar-day", "Calendar, day", `${DASHBOARD}/calendar?view=day`),
  owner("calendar-week", "Calendar, week", `${DASHBOARD}/calendar?view=week`),
  owner("bookings", "Bookings", `${DASHBOARD}/bookings`),
  owner("bookings-empty", "Bookings, nothing found", `${DASHBOARD}/bookings?q=zzzzzz`),
  owner("booking-detail", "A booking", `${DASHBOARD}/bookings`, {
    open: async (page) => {
      await page
        .getByText(/BA-[A-Z0-9]{6}|Harper|Lane|Rowe/)
        .filter({ visible: true })
        .first()
        .click();
      await dialog(page);
    },
    overlay: true,
  }),
  owner("booking-new", "New booking", `${DASHBOARD}/bookings?new=1`, { open: dialog, overlay: true }),
  owner("customers", "Customers", `${DASHBOARD}/customers`),
  owner("customer", "A customer", (f) => `${DASHBOARD}/customers/${f.customerId}`),
  owner("customer-new", "Add a customer", `${DASHBOARD}/customers`, {
    open: clickOpens(/add client|new client/i),
    overlay: true,
  }),
  owner("services", "Services", `${DASHBOARD}/services`),
  owner("service-edit", "Edit a service", `${DASHBOARD}/services`, {
    open: clickOpens(/initial assessment/i),
    overlay: true,
  }),
  owner("offers", "Offers", `${DASHBOARD}/offers`),
  owner("offer-new", "New offer", `${DASHBOARD}/offers`, { open: clickOpens(/new offer/i), overlay: true }),
  owner("staff", "Staff and hours", `${DASHBOARD}/resources`),
  owner("staff-new", "Add staff", `${DASHBOARD}/resources`, { open: clickOpens(/^add/i), overlay: true }),
  owner("sign-ins", "Who can sign in", `${DASHBOARD}/team`),
  owner("invite", "Invite someone", `${DASHBOARD}/team`, { open: clickOpens(/invite/i), overlay: true }),
  owner("reports", "Reports", `${DASHBOARD}/reports`),
  owner("agent-requests", "Requests from AI apps", `${DASHBOARD}/approvals`),
  owner("agent-request", "One AI request", (f) => f.businessApprovalPath),
  owner("notifications", "Notifications", `${DASHBOARD}/notifications`),
  owner("dashboard-not-found", "Dashboard page not found", `${DASHBOARD}/nothing-here`),
  owner("command-menu", "Search and commands", DASHBOARD, { open: clickOpens(/search/i), overlay: true }),
  owner("assistant", "The assistant", DASHBOARD, {
    open: clickOpens(new RegExp(ASSISTANT_NAME + "\\b")),
    overlay: true,
  }),
  owner("account-menu", "Account menu", DASHBOARD, { open: click(/account|avery/i), overlay: true }),

  setting("general", "General"),
  setting("branding", "Look of the booking page"),
  setting("policies", "Booking rules"),
  setting("release-schedules", "When bookings open"),
  setting("customer-groups", "Customer groups"),
  setting("questions", "Questions"),
  setting("marketplace", "Explore listing"),
  setting("ai-agents", "AI agents"),
  setting("payments", "Payments"),
  setting("billing", "Plan and billing"),
];

export const pathOf = (screen: Screen) =>
  typeof screen.path === "string" ? screen.path : screen.path(fixtures());
