/**
 * The owner's daily dashboard: today, the calendar, bookings, customers and reports. How we write: docs/writing.md.
 *
 * A business has its own words for a booking, a customer and its staff or rooms. They come in as `booking`, `customer`
 * and `resource`; `Booking` is the same word with a capital, and `bookings` is more than one.
 */

/* ---------------------------------------------- Every dashboard page ---------------------------------------------- */

/** The menu. Bookings, customers and staff use the business's own words when it has them. */
export const sections = {
  today: "Today",
  calendar: "Calendar",
  bookings: "Bookings",
  customers: "Customers",
  services: "Services",
  offers: "Offers",
  resources: "Staff and rooms",
  team: "Team",
  site: "Website",
  reports: "Reports",
  settings: "Settings",
};

/** The browser tab. */
export const pageTitles = {
  offers: "Offers",
  notifications: "Notifications",
};

/** The list of settings, also shown in search. */
export const settingsMenu = {
  general: {
    label: "General",
    description: "Name, address, time zone and contact details.",
  },
  branding: {
    label: "Branding",
    description: "Your colour, logo, cover photo and the words you use.",
  },
  policies: {
    label: (Booking: string) => `${Booking} rules`,
    description: "How late people can book or cancel, refunds, and time to pay.",
  },
  releaseSchedules: {
    label: "When bookings open",
    description: (customers: string) => `The day and time ${customers} can start booking online.`,
  },
  customerGroups: {
    label: (Customer: string) => `${Customer} groups`,
    description: "Groups with their own times or services.",
  },
  questions: {
    label: "Questions",
    description: (customers: string) => `What to ask ${customers} when they book.`,
  },
  marketplace: {
    label: "Marketplace",
    description: (customers: string) => `Let new ${customers} find you on bookanything.`,
  },
  aiAgents: {
    label: "AI apps",
    description: "Let your team run the business from Claude, ChatGPT and other AI apps.",
  },
  payments: {
    label: "Payments",
    description: "How you take payments.",
  },
  billing: {
    label: "Billing",
    description: "Your bookanything plan.",
  },
};

export const dashboardPage = {
  opening: "Opening your dashboard",
  businessNotFound: {
    title: "Business not found",
    body: (address: string) =>
      `We can't find “${address}” on this account. Check the web address, or sign in with the account that runs the business.`,
  },
  backToToday: "Back to Today",
};

export const search = {
  searching: "Searching…",
  settings: "Settings",
};

/** Beside a question or answer about something private, such as health. */
export const sensitive = {
  label: "Sensitive",
  help: "We never email this or share it with AI.",
};

export const imageUpload = {
  prompt: "Drop an image here or click to choose one",
  help: (megabytes: number) =>
    `PNG, JPEG or WebP, up to ${megabytes} MB. We remove the location and other hidden details.`,
  uploading: "Uploading…",
  uploadingLabel: "Uploading",
  failed: "We couldn't upload that image. Try again.",
};

/* ----------------------------------------------------- Statuses ---------------------------------------------------- */

/** Where a booking stands. The description shows when you point at it. */
export const bookingStatus = {
  held: {
    label: "Waiting for payment",
    description: "We're keeping this time while the customer pays.",
  },
  pendingApproval: {
    label: "Needs approval",
    description: "Waiting for the business to approve it.",
  },
  confirmed: { label: "Confirmed", description: "This is booked." },
  completed: { label: "Completed", description: "This has taken place." },
  cancelled: { label: "Cancelled", description: "This was cancelled, so the time is free again." },
  noShow: { label: "No-show", description: "The customer didn't come." },
  expired: { label: "Expired", description: "The customer didn't pay in time." },
};

/** Where a payment stands. */
export const paymentStatus = {
  notRequired: { label: "Free", description: "Nothing to pay." },
  pending: { label: "Not paid yet", description: "Waiting for the customer to pay." },
  paid: { label: "Paid", description: "Paid in full." },
  partiallyRefunded: { label: "Partly refunded", description: "Part of the money was given back." },
  refunded: { label: "Refunded", description: "The money was given back." },
  failed: { label: "Payment didn't work", description: "The payment didn't go through." },
  payAtVenue: { label: "Pay in person", description: "Not paid yet. The customer pays in person." },
};

/* ------------------------------------------------------- Today ------------------------------------------------------ */

export const overview = {
  calendar: "Calendar",
  newBooking: (booking: string) => `New ${booking}`,

  stats: {
    today: "Today",
    happeningNow: (count: number) => `${count} happening now`,
    needApproval: (count: number) => (count === 1 ? "1 needs approval" : `${count} need approval`),
    nextAt: (time: string) => `Next at ${time}`,
    allDone: "All done for today",
    nothingBooked: "Nothing booked",
    nextSevenDays: "Next 7 days",
    upcoming: (bookings: string) => `Upcoming ${bookings}`,
    bookedLastThirtyDays: "Booked in the last 30 days",
    revenue: "Revenue",
    revenueHint: "Last 30 days, after refunds",
  },

  planLimit: {
    reached: (limit: number, bookings: string) => `You've used all ${limit} ${bookings} this month.`,
    reachedNext: "People can't book online until next month, unless you move to a bigger plan.",
    over: (extra: string, bookings: string) =>
      `You've taken ${extra} more ${bookings} than your plan covers this month.`,
    overCost: (cost: string) => `We'll add ${cost} to your next bill.`,
    seePlans: "See plans",
  },

  approvals: {
    title: "Waiting for your approval",
    seeAll: "See all",
    approve: "Approve",
    approveLabel: (name: string) => `Approve ${name}`,
    decline: "Decline",
    declineLabel: (name: string) => `Decline ${name}`,
  },

  today: {
    title: (bookings: string) => `Today's ${bookings}`,
    all: (bookings: string) => `All ${bookings}`,
    empty: {
      title: "Nothing booked today",
      body: (bookings: string) => `New ${bookings} for today show up here.`,
    },
    finished: (count: number) => `${count} finished earlier today`,
    now: (time: string) => `Now · ${time}`,
    dayOver: "That's everything for today.",
    tomorrow: "Tomorrow",
    nextDay: (day: string, count: number, bookings: string, time: string) =>
      `${day}: ${count} ${bookings}, first at ${time}`,
  },

  setup: {
    title: "Get set up",
    oneLeft: "One step left",
    progress: (done: number, total: number) => `${done} of ${total} done`,
    progressLabel: "Setup progress",
    askOwner: "Ask the owner to do this.",
    services: { label: "Add your services", hint: "What people can book, how long it takes and the price." },
    resources: {
      label: (resources: string) => `Add ${resources}`,
      hint: "The people, rooms or equipment that get booked.",
    },
    hours: {
      label: "Set your hours",
      hint: (resource: string) => `When each ${resource} can be booked.`,
    },
    payments: {
      label: "Connect payments",
      hint: "Take payment when people book. We don't take a cut. Stripe charges a card fee.",
    },
    branding: { label: "Add your logo and colour", hint: "You can add a cover photo too." },
    publish: { label: "Publish your page", hint: "Then share the link so people can book." },
    aiApp: {
      label: "Connect your AI app",
      hint: "Ask it questions about your business, or to do things for you.",
    },
  },

  share: {
    title: "Booking page",
    draft: "Not published",
    draftBody: "Only your team can see it until you publish it.",
    paused: "Paused",
    pausedBody: "People can see the page, but they can't book online.",
    live: "Live",
    liveBody: "Add the link to your website, Instagram or Google profile.",
    liveBodyStaff: (customers: string) => `The link ${customers} use to book.`,
    copy: "Copy link",
    copied: "Link copied",
    open: "Open booking page",
    publish: "Publish your page",
  },
};

/* ----------------------------------------------------- Calendar ---------------------------------------------------- */

export const calendar = {
  title: "Calendar",

  toolbar: {
    view: "Calendar view",
    day: "Day",
    week: "Week",
    list: "List",
    previousDay: "Previous day",
    nextDay: "Next day",
    previousWeek: "Previous week",
    nextWeek: "Next week",
    today: "Today",
    toApprove: (count: number) => `${count} to approve`,
    newBooking: (booking: string) => `New ${booking}`,
    options: "View options",
    optionsShort: "View",
    showCancelled: "Show cancelled",
  },

  /** How tall an hour is drawn. */
  size: {
    title: "Calendar size",
    comfortable: { label: "Large", hint: "Room for every detail" },
    compact: { label: "Small", hint: "About twice as many hours" },
    fit: { label: "Whole day", hint: "Your working day on one screen, if it fits" },
  },

  /** The menu that chooses whose columns show. */
  picker: {
    label: (resource: string) => `Filter by ${resource}`,
    labelWithChoice: (resource: string, choice: string) => `Filter by ${resource}: ${choice}`,
    find: "Find by name",
    noMatch: "Nothing matches that name.",
    allStaff: "All staff",
    allRooms: "All rooms",
    allStaffAndRooms: "All staff and rooms",
    all: (resources: string) => `All ${resources}`,
    allStaffAnd: (name: string) => `All staff and ${name}`,
    allStaffAndMore: (count: number) => `All staff and ${count} more`,
    selected: (count: number) => `${count} selected`,
    deleteGroup: (name: string) => `Delete group ${name}`,
    saveGroup: "Save as a group",
    groupName: "Group name",
    save: "Save",
  },

  /** The top of each column. */
  column: {
    booked: (count: number) => `${count} booked`,
    position: (column: number, total: number) => `${column} of ${total}`,
    range: (first: number, last: number, total: number) => `${first}–${last} of ${total}`,
    closed: "Closed",
    timeOff: "Time off",
    notWorking: "Not working",
    inactive: "Not in use",
  },

  /** Several bookings drawn as one block. */
  group: {
    label: (service: string, time: string, booked: string) => `${service}, ${time}, ${booked}`,
    labelNeedsApproval: (label: string) => `${label}, some need approval`,
    someNeedApproval: "Some need approval",
    more: (count: number, bookings: string) => `${count} more ${bookings}`,
    timeRange: (title: string, from: string, until: string) => `${title}, ${from} to ${until}`,
  },

  empty: {
    title: (resources: string) => `No ${resources} yet`,
    body: (resource: string, bookings: string) =>
      `The calendar has a column for each ${resource}. Add the first one to start taking ${bookings}.`,
  },

  footer: {
    updating: "Updating…",
    tapToBook: "Tap a free time to book",
    notWorking: "Not working",
    closed: "Closed",
    gap: "Gap between bookings",
  },
};

/* ----------------------------------------------------- Bookings ---------------------------------------------------- */

export const bookingsList = {
  newBooking: (booking: string) => `New ${booking}`,

  tabs: {
    label: "Views",
    upcoming: "Upcoming",
    toApprove: "To approve",
    today: "Today",
    past: "Past",
  },

  filters: {
    search: "Search",
    searchLabel: (bookings: string) => `Search ${bookings}`,
    searchHelp: "Name, email, phone or reference",
    button: "Filters",
    clear: "Clear filters",
    dates: "Dates",
    datesLabel: "Dates to show",
    from: "From",
    to: "To",
    status: "Status",
    resourceLabel: (resource: string) => `Filter by ${resource}`,
    allResources: (resources: string) => `All ${resources}`,
    service: "Service",
    serviceLabel: "Filter by service",
    allServices: "All services",
  },

  /** The choices under Dates. */
  ranges: {
    upcoming: "From today",
    today: "Today",
    next7: "Next 7 days",
    past30: "Past 30 days",
    all: "All dates",
    custom: "Choose dates",
  },

  table: {
    label: "Results",
    time: "Time",
    service: "Service",
    with: "With",
    status: "Status",
    price: "Price",
    reference: "Reference",
    loadMore: "Load more",
  },

  noMatch: {
    title: (bookings: string) => `No ${bookings} match`,
    body: "Try clearing the search or filters.",
  },
  empty: {
    title: (bookings: string) => `No upcoming ${bookings}`,
    body: (Bookings: string) =>
      `${Bookings} from your booking page, and ones you add yourself, show up here.`,
  },
};

/* --------------------------------------------------- One booking ---------------------------------------------------- */

export const bookingDetail = {
  title: (Booking: string) => `${Booking} details`,
  copyReference: "Copy reference",
  copyReferenceLabel: (reference: string) => `Copy reference ${reference}`,
  referenceCopied: "Reference copied",

  noAccess: {
    title: (booking: string) => `You can't open this ${booking}`,
    body: "It may have been removed, or it's on a calendar you can't see.",
  },

  waitingForPayment: (time: string) => `We're keeping this time until ${time} while they pay.`,
  waitingForApproval: (customer: string) => `We'll tell the ${customer} when you approve or decline.`,
  cancelled: {
    byCustomer: (customer: string) => `Cancelled by the ${customer}`,
    byBusiness: "Cancelled by the business",
    automatically: "Cancelled automatically",
    unknown: "Cancelled",
    on: (what: string, when: string) => `${what} on ${when}`,
  },

  paymentLink: {
    title: "Payment link",
    body: (customer: string, booking: string) =>
      `The ${customer} pays online with this link to confirm the ${booking}.`,
    copy: "Copy payment link",
    copied: "Payment link copied",
    copyFailed: "We couldn't copy the link. Select it and copy it yourself.",
    resend: "Send payment link again",
    sent: (email: string) => `Payment link sent to ${email}`,
    noEmail: "We don't have an email address. Copy the link and send it yourself.",
  },

  summary: {
    service: "Service",
    addons: "Add-ons",
    with: "With",
    noContact: "No contact details",
    viewProfile: "View profile",
    gap: {
      before: (before: number) => `We keep ${before} min free before this.`,
      after: (after: number) => `We keep ${after} min free after this.`,
      both: (before: number, after: number) =>
        `We keep ${before} min free before this and ${after} min free after.`,
    },
    /** Where it was booked, then when. */
    bookedOnPage: (when: string) => `Booked on your booking page, ${when}`,
    bookedByTeam: (when: string) => `Added by your team, ${when}`,
    bookedByApp: (when: string) => `Booked through a connected app, ${when}`,
    bookedByAi: (when: string) => `Booked by an AI assistant, ${when}`,
  },

  payment: {
    title: "Payment",
    price: "Price",
    deposit: "Deposit",
    paid: "Paid",
    refunded: "Refunded",
    dueInPerson: "To pay in person",
    due: "Still to pay",
    markPaid: "Mark as paid in person",
    markPaidTitle: (amount: string) => `Mark ${amount} as paid in person?`,
    markPaidBody: "This adds the money to your reports. You can't undo it or refund it online.",
    markPaidConfirm: "Mark as paid",
    markedPaid: (amount: string) => `${amount} marked as paid in person`,
    /** Each payment: what it was, how it was made and how it went. */
    charge: "Payment",
    refund: "Refund",
    providers: { dev: "test payment", in_person: "in person", stripe: "Stripe" } as Record<string, string>,
    states: {
      succeeded: "done",
      pending: "not finished yet",
      failed: "didn't go through",
    } as Record<string, string>,
  },

  answers: {
    title: "Answers",
    hidden: "Hidden",
    show: "Show answer",
    hide: "Hide answer",
  },

  customerNote: (customer: string) => `Note from the ${customer}`,

  notes: {
    title: "Team notes",
    onlyTeam: "Only your team sees these",
    unsaved: "Not saved yet · ⌘↵ to save",
    placeholder: "Add a note",
    discard: "Don't save",
    save: "Save notes",
    saved: "Notes saved",
  },

  history: { title: "History" },
};

export const bookingActions = {
  closed: (booking: string) => `This ${booking} is closed.`,
  nothingYet: "Nothing to do yet.",
  approve: "Approve",
  approved: (Booking: string) => `${Booking} approved`,
  decline: "Decline",
  markCompleted: "Mark as completed",
  markedCompleted: "Marked as completed",
  markNoShow: "Mark as no-show",
  markedNoShow: "Marked as no-show",
  changeToCompleted: "Change to completed",
  changeToNoShow: "Change to no-show",
  move: "Change time",
  cancel: (booking: string) => `Cancel ${booking}`,
  more: "More actions",
};

export const declineBooking = {
  title: (booking: string) => `Decline this ${booking}?`,
  body: (customer: string) => `We'll email the ${customer}, and the time will be free again.`,
  refund: (amount: string) => ` We'll refund the full ${amount} they paid online.`,
  reason: "Reason",
  reasonHelp: (customer: string) => `We'll include this in the email to the ${customer}.`,
  reasonPlaceholder: "e.g. We're fully booked that week",
  confirm: "Decline",
  keep: "Go back",
  done: (Booking: string) => `${Booking} declined`,
};

export const cancelBooking = {
  title: (booking: string) => `Cancel this ${booking}?`,
  body: "Other people can book this time straight away.",
  refund: "Refund",
  policy: { title: "Follow your rules", body: "You give a full refund when you cancel." },
  full: { title: "Full refund" },
  none: { title: "No refund", body: "You keep what they paid." },
  reason: "Reason",
  reasonHelp: (customer: string) => `We'll include this in the email to the ${customer}.`,
  reasonHelpNoEmail: "Only your team sees this, in the history.",
  reasonPlaceholder: "e.g. We have to close early today",
  email: (customer: string) => `Email the ${customer}`,
  emailHelp: "Tells them it's cancelled.",
  emailHelpRefund: "Tells them it's cancelled, and about the refund.",
  keep: (booking: string) => `Keep ${booking}`,
  confirm: (booking: string) => `Cancel ${booking}`,
  done: (Booking: string) => `${Booking} cancelled`,
  refundOnItsWay: (amount: string) => `The ${amount} refund is on its way.`,
};

/** What a cancellation gives back. */
export const refunds = {
  nothingPaid: "They haven't paid anything online, so there's nothing to refund.",
  policy: (amount: string) =>
    `When you cancel, your rules give a full refund. ${amount} goes back to the way they paid.`,
  full: (amount: string) => `The full ${amount} goes back to the way they paid.`,
  none: (amount: string) => `No refund. You keep the ${amount} they paid online.`,
  paidInPerson: (amount: string) =>
    `They paid ${amount} in person. We can't refund that online, so give it back in person.`,
};

export const moveBooking = {
  title: "Change the time",
  now: (when: string) => `now ${when}`,
  date: "Date",
  with: "With",
  sameAsNow: (name: string) => `${name} (same as now)`,
  anyone: (resource: string) => `Any free ${resource}`,
  time: "Time",
  email: (customer: string) => `Email the ${customer}`,
  emailHelp: "Tells them the new date and time.",
  confirm: (time: string) => `Move to ${time}`,
  pickTime: "Pick a time",
  done: (when: string) => `Moved to ${when}`,
  taken: "Someone just took that time. Pick another one.",
};

/** Choosing a time, for a new booking or to move one. */
export const timePicker = {
  mode: "How to pick the time",
  freeTimes: "Free times",
  exactTime: "Exact time",
  exactLabel: "Start time",
  exactHelp: "Choose any time. We'll still check that it's free.",
  partOfDay: "Part of the day",
  groupLabel: (part: string) => `${part} times`,
  left: (count: number) => `${count} left`,
  none: (date: string) => `No free times on ${date}`,
  nextFree: (date: string) => `Next free day: ${date}`,
  noneThisWeek: "Nothing is free in the week after that either. Try another date or set an exact time.",
};

/** What happened to a booking, in its history. */
export const history = {
  actions: {
    created: (Booking: string) => `${Booking} created`,
    updated: "Details changed",
    approved: "Approved",
    declined: "Declined",
    cancelled: "Cancelled",
    moved: "Time changed",
    completed: "Marked as completed",
    noShow: "Marked as no-show",
    statusChanged: "Status changed",
    expired: "Not paid in time",
    confirmed: "Confirmed",
    paymentLinkSent: "Payment link sent",
    paid: "Payment received",
    paidInPerson: "Paid in person",
    paymentFailed: "Payment didn't go through",
    refunded: "Refund sent",
    refundedLate: "Paid too late, so refunded",
  },
  /** Who did it, when we don't have a name. */
  people: {
    owner: "Owner",
    member: "Team",
    system: "Automatic",
    ai: "AI assistant",
    api: "Connected app",
    unknown: "Someone",
  },
  reason: (reason: string) => `“${reason}”`,
  refunded: (amount: string) => `${amount} refunded`,
  to: (whenOrEmail: string) => `to ${whenOrEmail}`,
};

/** Where a booking was made. */
export const bookingSources = {
  public: "Booking page",
  dashboard: "Dashboard",
  api: "Connected app",
  ai: "AI assistant",
};

/* --------------------------------------------------- New booking ---------------------------------------------------- */

export const newBooking = {
  title: (booking: string) => `New ${booking}`,
  who: (name: string) => ` with ${name}`,
  timeZone: (city: string) => `${city} time`,
  noServices: (booking: string) => `Add a service first. Every ${booking} is for a service.`,

  service: {
    label: "Service",
    choose: "Choose a service",
    otherServices: "Services",
    private: "Private",
    option: "Option",
    addons: "Add-ons",
    free: "Free",
  },

  when: {
    date: "Date",
    with: "With",
    anyone: (resource: string) => `Any free ${resource}`,
    startTime: "Start time",
    optionFirst: "Choose an option to see free times.",
  },

  customer: {
    find: (customer: string) => `Find a ${customer}`,
    findPlaceholder: "Search by name, email or phone",
    searchPlaceholder: "Name, email or phone…",
    searching: "Searching…",
    noneFound: (customers: string) => `No ${customers} found.`,
    addNew: (customer: string) => `New ${customer}`,
    addNewNamed: (customer: string, typed: string) => `New ${customer}: “${typed}”`,
    searchExisting: (customers: string) => `Search your ${customers}`,
    name: "Name",
    namePlaceholder: "Alex Morgan",
    email: "Email",
    emailHelp: "For confirmations and reminders.",
    emailPlaceholder: "alex@example.com",
    phone: "Phone",
  },

  questions: {
    title: "Questions",
    answered: (answered: number, total: number) => `${answered} of ${total} answered`,
    optional: "You can skip these",
    help: "You can skip these when you book for someone. Fill in what you know.",
  },

  payment: {
    title: "Payment and email",
    summary: (payment: string, email: string) => `${payment} · ${email}`,
    label: "Payment",
    online: { title: "Online", body: "Confirmed when they pay", notConnected: "Connect payments first" },
    inPerson: { title: "In person", body: "Pay on the day" },
    free: { title: "Free", body: "Nothing to pay" },
    email: (customer: string) => `Email the ${customer}`,
    emailHelp: "Confirms it, with a link to change or cancel.",
    emailOn: "Confirmation email",
    emailOff: "No email",
  },

  notes: {
    title: "Notes",
    onlyTeam: "Only your team sees these",
    label: "Team notes",
    placeholder: "Add a note",
  },

  footer: {
    noTime: "No time yet",
    create: (booking: string) => `Create ${booking}`,
  },

  created: {
    title: (Booking: string) => `${Booking} created`,
    waiting: (minutes: number, customer: string) =>
      `We'll keep the time for ${minutes} min while the ${customer} pays.`,
    view: "View",
  },

  errors: {
    service: "Choose a service",
    option: "Choose an option",
    time: "Pick a time",
    exactTime: "Enter a start time",
    customer: "Choose who this is for",
    taken: "Someone just took that time. Pick another one.",
    takenToast: "That time is no longer free.",
    planLimit: (reason: string, bookings: string) =>
      `${reason} To keep taking ${bookings}, go to Settings, then Billing, and choose a bigger plan.`,
    paymentsNotConnected:
      "You can't take online payments yet. Choose “In person”, or connect payments in Settings.",
  },
};

/** After making a booking that has to be paid online. */
export const bookingToPay = {
  title: (Booking: string) => `${Booking} waiting for payment`,
  body: (time: string, customer: string, amount: string) =>
    `We're keeping this time until ${time}. It's confirmed as soon as the ${customer} pays ${amount}. If they don't pay by then, other people can book it.`,
  deposit: (amount: string) => `the ${amount} deposit`,
  linkEmailed: (email: string) =>
    `We've emailed this link to ${email}. You can also copy it and send it yourself.`,
  linkToSend: (customer: string) => `Copy the link and send it to the ${customer} by text or email.`,
  view: (booking: string) => `View ${booking}`,
  done: "Done",
};

/* ----------------------------------------------------- Customers --------------------------------------------------- */

export const customersList = {
  body: (business: string) => `People who have booked with ${business}, and anyone you've added.`,
  bodyStaff: "People who have booked with you, and people who have no bookings yet.",
  add: (customer: string) => `Add ${customer}`,
  searchPlaceholder: "Search by name, email or phone",
  searchLabel: (customers: string) => `Search ${customers}`,
  noMatch: {
    title: (customers: string, typed: string) => `No ${customers} match “${typed}”`,
    body: "Check the spelling, or search by email or phone instead.",
  },
  empty: {
    title: (customers: string) => `No ${customers} yet`,
    body: (Customers: string, booking: string) =>
      `${Customers} show up here after their first ${booking}. You can also add them yourself.`,
  },
  table: {
    name: "Name",
    contact: "Contact",
    group: "Group",
    lastVisit: "Last visit",
    hasAccount: "Has an account",
    noEmail: "No email",
  },
  addDialog: {
    title: (customer: string) => `Add a ${customer}`,
    body: "For people who book by phone or in person.",
    done: (name: string) => `${name} added`,
  },
};

export const customerDetail = {
  notFound: (Customer: string) => `${Customer} not found`,
  noAccess: {
    title: (customer: string) => `You can't open this ${customer}`,
    body: (bookings: string) =>
      `Their details may have been deleted, or their ${bookings} are all on calendars you can't see.`,
  },
  hasAccount: "Has an account",
  story: {
    count: (count: number, bookings: string, upcoming: number) =>
      `${count} ${bookings}, ${upcoming} upcoming.`,
    next: (when: string) => `Next ${when}.`,
    since: (Customer: string, month: string) => `${Customer} since ${month}.`,
  },
  more: "More actions",
  download: "Download their details",
  downloaded: "Details downloaded",
  erase: (customer: string) => `Delete ${customer}…`,
  newBooking: (booking: string) => `New ${booking}`,

  bookings: {
    emptyTitle: (bookings: string) => `No ${bookings} yet`,
    emptyBody: (firstName: string) => `Book something for ${firstName}.`,
    upcoming: "Upcoming",
    past: "Past",
    when: "When",
    service: "Service",
    price: "Price",
  },

  details: {
    title: "Details",
    edit: "Edit details",
    email: "Email",
    phone: "Phone",
    group: "Group",
    noGroup: "No group",
    notes: "Notes",
    save: "Save changes",
    saved: "Saved",
  },
};

export const customerForm = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  group: "Group",
  groupHelp: "A group can have its own times or services.",
  noGroup: "No group",
  ownTimesOnly: (group: string) => `${group} (only its own times)`,
  notes: "Notes",
  notesHelp: "Only your team sees these.",
  errors: {
    name: "Enter a name",
    nameTooLong: (max: number) => `The name must be ${max} letters or fewer`,
    email: "Enter a full email address, like name@example.com",
    phone: "Enter a full phone number, like +353 87 123 4567",
    notesTooLong: (max: number) => `Notes must be ${max} letters or fewer`,
  },
};

/** Deleting a customer's personal details for good. */
export const eraseCustomer = {
  title: (name: string) => `Delete ${name}?`,
  body: (booking: string, bookings: string) =>
    `We'll remove their name, email, phone number, notes and answers from every ${booking}. The ${bookings} stay in your reports without their details. You can't undo this.`,
  typeName: (name: string) => `Type ${name} to confirm`,
  keep: (customer: string) => `Keep ${customer}`,
  confirm: "Delete for good",
  done: "Details deleted",
};

/* ------------------------------------------------------ Reports ---------------------------------------------------- */

export const reports = {
  title: "Reports",
  period: (from: string, to: string, days: number) =>
    `${from} – ${to} · ${days} ${days === 1 ? "day" : "days"}`,

  noAccess: {
    title: "Only admins can see reports",
    body: "Ask an owner or admin for the numbers.",
  },

  ranges: {
    label: "Dates to show",
    last7: "Last 7 days",
    last30: "Last 30 days",
    last90: "Last 90 days",
    thisMonth: "This month",
    lastMonth: "Last month",
    thisYear: "This year",
    custom: "Choose dates",
  },

  totals: {
    confirmed: (count: number) => `${count} confirmed`,
    revenue: "Revenue",
    perDay: (amount: string) => `${amount} a day`,
    share: (percent: number, bookings: string) => `${percent}% of ${bookings}`,
    cancelled: "Cancelled",
    noShows: "No-shows",
    newCustomers: (customers: string) => `New ${customers}`,
    newCustomersHint: "Added in these dates",
    refunded: "Refunded",
    refundedHint: (customers: string) => `Given back to ${customers}`,
    more: "More numbers",
    fewer: "Fewer numbers",
  },

  perDay: {
    bookings: (Bookings: string) => `${Bookings} per day`,
    revenue: "Revenue per day",
    display: "Show as",
    chart: "Chart",
    table: "Table",
    chartLabel: (title: string, days: number) =>
      `${title}, ${days} days. Switch to the table for exact numbers.`,
    date: "Date",
    revenueColumn: "Revenue",
    empty: {
      title: "Nothing booked in these dates",
      body: (bookings: string) => `Choose more days, or come back when you have ${bookings}.`,
    },
  },

  byService: {
    title: "By service",
    body: (Bookings: string) => `${Bookings} and revenue for each service.`,
    empty: (bookings: string) => `No ${bookings} in these dates.`,
  },

  howBusy: {
    title: (resource: string) => `How busy each ${resource} is`,
    body: "How much of the open hours were booked.",
    share: (booked: string, open: string) => `${booked} of ${open}`,
    meterLabel: (name: string) => `How busy ${name} is`,
    empty: "Nothing to show yet.",
  },
};
