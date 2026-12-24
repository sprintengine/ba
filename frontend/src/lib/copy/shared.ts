/** Words used on every part of the site: menus, loading, errors. How we write: docs/writing.md. */

export const errorState = {
  title: "This didn't load",
  tryAgain: "Try again",
  offline: {
    title: "We can't connect right now",
    body: "Check your internet and try again.",
  },
  signedOut: {
    title: "You've been signed out",
    body: "Sign in again to carry on.",
    action: "Sign in",
  },
};

export const noAccess = {
  title: "You can't open this page",
  body: "It may have been removed, or you may need to sign in with a different account.",
  action: "Go to dashboard",
};

/** The page that shows when an address leads nowhere. */
export const notFound = {
  pageTitle: "Page not found",
  title: "Page not found",
  body: "The link may be wrong, or the page may have moved.",
  findBusiness: "Find a business",
  home: "Go to the home page",
};

/** The page that shows when a page breaks. */
export const brokenPage = {
  title: "This page didn't load",
  body: "Something went wrong on our side. Try again in a minute.",
  tryAgain: "Try again",
};

/** What people see when we can't load or save something, and we have nothing more exact to say. */
export const requestErrors = {
  unknown: "Something went wrong. Try again in a minute.",
  slow: "This is taking too long. Check your internet and try again.",
  offline: "We can't connect right now. Check your internet and try again.",
  down: "bookanything isn't working right now. Try again in a few minutes.",
  signIn: "Sign in to carry on.",
  noAccess: "You don't have access to this.",
  notFound: "We couldn't find that. It may have been removed.",
  tooMany: "You've tried too many times. Wait a minute, then try again.",
};

/** What browsers, search results and home screens say about the whole site. */
export const siteInfo = {
  title: "bookanything: online booking for any business",
  titleOnPage: "%s · bookanything",
  description:
    "Let customers book and pay online. For physios, car washes, music teachers, clinics and anyone who works by appointment. The first 100 bookings each month are free. We don't take a cut of payments. Stripe charges a card fee.",
  appDescription: "Your bookings, calendar and payments in one place.",
};

/** Words on buttons, fields and pop-ups all over the site. */
export const controls = {
  loading: "Loading",
  working: "Working",
  close: "Close",
  cancel: "Cancel",
  confirm: "Yes, go ahead",
  optional: "Optional",
  optionalSpoken: "(optional)",
  notAdded: "Not added",
  example: "Example",
  choose: "Choose…",
  pickDate: "Pick a date",
  search: "Search…",
  clearSearch: "Clear search",
  noResults: "Nothing found",
};

export const discardChanges = {
  title: "Leave without saving?",
  body: "You'll lose the changes that you made here.",
  stay: "Keep editing",
  leave: "Leave without saving",
};

export const calendarPicker = {
  label: "Calendar",
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  previousMonth: "Previous month",
  nextMonth: "Next month",
  lockedDay: (date: string) => `${date}, not open for booking yet`,
};

export const colourPicker = {
  label: "Brand colour",
  custom: "Pick your own colour",
  code: "Colour code",
  sample: "Book now",
  easyToRead: "Easy to read",
  hardToRead: "Hard to read. We'll adjust it for you.",
};

export const depositBadge = {
  label: "Deposit paid",
  hint: "The deposit is paid. The rest is due at the appointment.",
};

export const themeChoice = {
  label: "Colours",
  light: "Light",
  dark: "Dark",
  system: "Match device",
};

/** The menu at the top of the public pages. */
export const siteMenu = {
  homeLink: "bookanything home",
  label: "Main",
  ai: "AI",
  how: "How it works",
  examples: "Examples",
  pricing: "Pricing",
  forBusinesses: "For businesses",
  myBookings: "My bookings",
  signIn: "Sign in",
  dashboard: "Dashboard",
  start: "Start for free",
  open: "Open menu",
  close: "Close menu",
  title: "Menu",
  phoneLabel: "Phone menu",
  kindsOfBusiness: "By type of business",
  openDashboard: "Open dashboard",
  freeNote: "Free for 100 bookings a month. No card needed.",
};

/** The kinds of business in the menu and the footer. */
export const businessKinds = {
  physio: { name: "Physiotherapy", short: "Physios" },
  carWash: { name: "Car wash and valeting", short: "Car washes" },
  musicLessons: { name: "Music lessons", short: "Music teachers" },
  gpPractice: { name: "GP practices", short: "GP practices" },
};

/** The bottom of the public pages. */
export const siteFooter = {
  about:
    "Online booking for physios, car washes, music teachers, clinics and anyone else who works by appointment. We don't take a cut of your payments. Stripe charges a card fee.",
  product: {
    title: "Product",
    features: "Features",
    pricing: "Pricing",
    ai: "Use your AI app",
    start: "Get started",
    signIn: "Sign in",
  },
  kinds: "Types of business",
  company: { title: "Company", contact: "Contact", terms: "Terms", privacy: "Privacy" },
  legal: (year: number) => `© ${year} bookanything · Made in Ireland`,
};

/** The menus around the dashboard. */
export const dashboardMenu = {
  label: "Dashboard",
  today: "Today",
  calendar: "Calendar",
  customers: "Customers",
  business: "Business",
  reports: "Reports",
  search: "Search",
  more: "More",
  phoneLabel: "Main pages",
  sheetTitle: "Menu",
  closeMenu: "Close menu",
  viewSite: "View website",
  viewBookingPage: "View booking page",
};

/** The menu that moves between businesses. */
export const businessMenu = {
  spoken: (business: string) => `${business}, switch business`,
  title: "Your businesses",
  create: "Add a business",
  home: "bookanything website",
  roles: { owner: "Owner", admin: "Admin", staff: "Staff", member: "Member" },
};

/** The menu behind your picture. */
export const accountMenu = {
  label: "Account menu",
  noName: "Signed in",
  testSignIn: "Test sign-in",
  myBookings: "My bookings",
  connectedApps: "Connected apps",
  signOut: "Sign out",
};

/** The search box that opens over the dashboard. */
export const searchMenu = {
  label: "Search",
  close: "Close search",
  placeholder: "Search or go to a page…",
  listening: "Listening…",
  nothing: "Nothing found",
  actions: "Do something",
  ask: (name: string) => `Ask ${name}…`,
  askThis: (name: string, question: string) => `Ask ${name}: "${question}"`,
  newBooking: (booking: string) => `New ${booking}`,
  editSite: "Edit website",
  editSiteWithAi: "Change website with AI",
  goTo: "Go to",
  switchBusiness: "Switch business",
  general: "Everything else",
  createBusiness: "Add a business",
  light: "Use light colours",
  dark: "Use dark colours",
  system: "Match my device's colours",
  signOut: "Sign out",
};

/** The frame around a business's public pages. */
export const businessPageFrame = {
  homeLink: (business: string) => `${business} home`,
  poweredBy: "Powered by bookanything",
};

/** What we say when a box on a form needs fixing, on any page. */
export const formErrors = {
  tooLong: (max: number) => `Use ${max} letters or fewer`,
  webAddress: {
    format: "Use 3 to 50 small letters, numbers or hyphens. Start and end with a letter or number.",
    doubleHyphen: "Use only one hyphen at a time",
    reserved: "You can't use this web address. Try another one.",
  },
  choices: {
    none: "Add at least one choice",
    tooMany: (max: number) => `You can add up to ${max} choices`,
    empty: "Fill in every choice, or remove the empty ones",
    tooLong: (max: number) => `Each choice must be ${max} letters or fewer`,
  },
  deposit: {
    negative: "The deposit can't be less than zero",
    missing: "Enter the deposit",
    tooHigh: "The deposit can't be more than the price",
  },
};

/** Days, times and prices, used all over the product. */
export const timeWords = {
  weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  today: "Today",
  tomorrow: "Tomorrow",
  yesterday: "Yesterday",
  minutes: (minutes: number) => `${minutes} min`,
  hours: (hours: number) => `${hours} h`,
  hoursAndMinutes: (hours: number, minutes: number) => `${hours} h ${minutes} min`,
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  free: "Free",
  /** "Dublin time" */
  inCity: (city: string) => `${city} time`,
};
