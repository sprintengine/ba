/** Words of the settings pages, payments, the team and when bookings open. How we write: docs/writing.md. */

/** The frame around every settings page: the menu, and the bar that saves. */
export const settingsFrame = {
  title: "Settings",
  sections: {
    business: "Your business",
    booking: "Taking bookings",
    reach: "Getting found",
    money: "Money",
  },
  picker: "Settings section:",
  noAccess: {
    title: "Only owners and admins can open settings",
    body: "Ask an owner or admin of this business to make the change.",
    back: "Back to Today",
  },
  save: {
    unsaved: "Unsaved changes",
    discard: "Undo changes",
    save: "Save changes",
    saved: "Changes saved",
    savedAloud: "Your changes are saved",
  },
};

/** Settings, General. */
export const generalSettings = {
  details: {
    title: "Business details",
    name: "Business name",
    address: "Web address of your booking page",
    addressHelp: "Use small letters, numbers and hyphens.",
    addressChanged: "If you change this, links you've already shared will stop working.",
    checking: "Checking the web address",
    free: "This web address is free",
    taken: "This web address is taken",
    takenShort: "This one is taken.",
    useInstead: (suggestion: string) => `Use ${suggestion}`,
    page: "Booking page",
    pageOnHelp: "Anyone with the link can book.",
    pageOffHelp: "Only your team can see it until you turn it on.",
    pageOn: "On",
    pageOff: "Off",
    about: "About",
    aboutHelp: "A sentence or two for the top of your booking page.",
  },
  region: {
    title: "Time and money",
    timezone: "Time zone",
    timezoneHelp: "Your calendar and emails use this.",
    timezoneSearch: "Search for a city",
    currency: "Currency",
    currencyHelp: "Changing this doesn't convert the prices you've already set.",
    format: "How dates and numbers look",
  },
  contact: {
    title: "Contact details",
    body: "People see these on your booking page and in confirmation emails. You can leave any of them out.",
    email: "Email",
    phone: "Phone",
    website: "Website",
    websitePlaceholder: "https://",
    address: "Address",
    line1: "Address line 1",
    line2: "Address line 2",
    city: "Town or city",
    postcode: "Postcode or Eircode",
    postcodePlaceholder: "Postcode",
  },
  saved: "Settings saved",
  remove: {
    title: "Delete this business",
    label: "What happens",
    /** The business is closed, not wiped: customers keep their links, and the owner can't reopen it. */
    help: (customers: string, bookings: string) =>
      `Your booking page goes offline and nobody can book. Your ${customers} can still see and cancel their ` +
      `${bookings}, but they can't move or pay for them, and they won't get reminders. We keep your records, but you ` +
      "can't bring the business back yourself. If you have a paid plan, cancel it in Billing first.",
    button: "Delete",
    buttonAloud: (name: string) => `Delete ${name}`,
    confirmTitle: (name: string) => `Delete ${name}?`,
    confirmBody: (customers: string, bookings: string) =>
      `Your booking page goes offline straight away, and you can't undo this yourself. Your ${customers} will only be able to see and cancel their ${bookings}.`,
    confirm: "Delete business",
    done: "Business deleted",
  },
  errors: {
    name: "Enter your business name",
    addressShort: "Use at least 3 letters or numbers",
    addressLetters: "Use only small letters, numbers and single hyphens",
    addressReserved: "We use that web address ourselves. Choose another one.",
    addressTaken: "That web address is taken. Choose another one.",
    email: "Enter an email address like name@example.com",
    phone: "Enter a phone number, using only numbers and spaces",
    website: "Enter the full web address, like https://example.com",
  },
};

/** Settings, Branding. */
export const brandingSettings = {
  preview: {
    title: "Preview",
    body: "The top of your booking page. It changes as you edit.",
    label: "Preview of your booking page",
    myBookings: (bookings: string) => `My ${bookings}`,
    bookOnline: "Book online",
    bookOne: (booking: string) => `Book ${/^[aeiou]/i.test(booking) ? "an" : "a"} ${booking}`,
    service: "Initial consultation",
    length: "45 min",
    next: "Continue",
  },
  look: {
    title: "Colour and pictures",
    body: "We adjust your colour when we need to, so that words stay easy to read.",
    colour: "Your colour",
    colourHelp: "We use it for buttons, links and the date that someone picks.",
    logo: "Logo",
    logoHelp: "A square picture works best. Upload one, or paste its web address.",
    logoUpload: "Upload a logo",
    logoAddress: "Web address of your logo",
    logoPlaceholder: "https://…/logo.png",
    cover: "Cover photo",
    coverHelp: "A wide photo for the top of your booking page. Three times as wide as it is tall works best.",
    coverHelpWithSite:
      "A wide photo that your website uses when it has no main photo. Three times as wide as it is tall works best.",
    coverUpload: "Upload a cover photo",
    coverAddress: "Web address of your cover photo",
    coverPlaceholder: "https://…/cover.jpg",
  },
  style: {
    title: "Style of your booking page",
    body: "This sets the lettering, corners and backgrounds. Your colour, logo and cover photo stay the same.",
  },
  words: {
    title: "Your words",
    body: "Use the words that your customers use. A physio has patients and appointments. A school has students and lessons.",
    booking: "What people book",
    customer: "Who books",
    resource: "Who or what they book",
    one: (label: string) => `${label}, for one`,
    many: (label: string) => `${label}, for more than one`,
  },
  errors: {
    image: "Enter the full web address of a picture, starting with https://",
    word: "Enter a word",
    colour: "Enter a colour code like #0e7c70",
  },
};

/** Settings, Booking rules. */
export const bookingRules = {
  when: {
    title: "When people can book",
    body: "These rules are for people who book online. A service can have its own rules, and your team can always book any free time.",
    notice: "Notice you need",
    noticeHelp: "People can't book online any closer to the start than this.",
    ahead: "How far ahead people can book",
    aheadHelp: "Counted from today. You can keep days closed for longer in “When bookings open”.",
    days: "days",
    nextOnly: "Show only the next free time",
    nextOnlyHelp: (customers: string) =>
      `${customers} see the earliest free time and can ask for a later one. Your team still sees every time.`,
    phone: "Ask for a phone number every time",
    phoneHelp: "When this is off, people can book online without giving one.",
  },
  cancelling: {
    title: "Cancelling and moving",
    summary: {
      notOnline: (customers: string) => `${customers} can't cancel online. They need to contact you.`,
      anyTime: (customers: string) =>
        `${customers} get a full refund if they cancel any time before the start.`,
      upTo: (customers: string, hours: number, late: string) =>
        `${customers} get a full refund if they cancel at least ${hours} ${hours === 1 ? "hour" : "hours"} before the start. After that, they get ${late}.`,
      lateNone: "no refund",
      lateFull: "a full refund too",
      latePart: (percent: number) => `${percent}% back`,
    },
    note: "If you cancel, people get a full refund unless you choose a smaller one. Stripe doesn't give you back its card fee.",
    cancel: "Let people cancel online",
    cancelHelp: "They can do it from their confirmation email or their account.",
    move: "Let people change the time online",
    moveHelp: "They can only pick a free time, and only while they can still cancel for free.",
    freeUntil: "People can cancel for free until",
    freeUntilHelp: "Hours before the start. Any later than this is a late cancellation.",
    hours: "hours",
    late: "Refund for a late cancellation",
    lateHelp: "How much they get back of what they paid online. You can always refund more yourself.",
    lateNone: "No refund",
    lateFull: "Full refund",
    latePart: (percent: number) => `${percent}%`,
  },
  paying: {
    title: "Time to pay",
    body: (customers: string) =>
      `When ${customers} pay online, we keep the time for them while they pay. If they don't pay, other people can book it.`,
    keep: "Keep the time for",
    keepHelp: "Give people long enough to pay, but not so long that others miss out.",
    keepHelpStripe: "Stripe needs at least 30 minutes.",
    minutes: "min",
  },
  errors: {
    days: "Enter a number of days",
    daysMin: "Enter at least 1 day",
    daysMax: "Enter 730 days (2 years) or fewer",
    hours: "Enter a number of hours",
    minutes: "Enter a number of minutes",
    minutesMin: "Enter at least 5 minutes",
  },
};

/** Settings, When bookings open: the list of rules and the days that open next. */
export const openingRules = {
  add: "New rule",
  list: {
    title: "Your rules",
    exampleTitle: "What a rule looks like",
    body: "For example, open each day for booking at 17:00 the day before. Your team can always book any free time.",
    exampleName: "Saturdays",
    exampleSummary: "Opens on Friday at 17:00, for all services",
    on: "On",
    off: "Off",
    edit: (name: string) => `Edit ${name}`,
    delete: (name: string) => `Delete ${name}`,
  },
  empty: {
    title: "Every day is open",
    body: "People can book any day, as far ahead as your booking rules allow.",
  },
  remove: {
    title: (name: string) => `Delete ${name}?`,
    body: "The days that it kept closed open for online booking straight away, as far ahead as your booking rules allow.",
    confirm: "Delete rule",
    done: "Rule deleted",
  },
  /** The services that no rule covers, by name. */
  notCovered: (names: string[]) =>
    names.length === 1
      ? `${names[0]} has no rule here. People can book it as far ahead as your booking rules allow.`
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} have no rule here. People can book them as far ahead as your booking rules allow.`,
  upcoming: {
    title: "Opening next",
    body: "You can change one of these without changing the rule.",
    pickRule: "Rule",
    none: (days: number) =>
      `Nothing opens in the next ${days} days. Every day with free times is already open.`,
    times: (count: number) => `${count} ${count === 1 ? "time" : "times"}`,
    byHand: "Closed until you open it",
    opened: (when: string) => `Opened ${when}`,
    opens: (when: string) => `Opens ${when}`,
  },
};

/** The form for one rule in "When bookings open". */
export const openingRuleForm = {
  newTitle: "New rule",
  editTitle: (name: string) => `Edit ${name}`,
  body: "Days stay closed for online booking until the time that you choose. Your team can always book them.",
  create: "Create rule",
  save: "Save changes",
  created: (name: string) => `${name} created`,
  saved: (name: string) => `${name} saved`,
  basics: {
    title: "Name",
    name: "Name",
    nameHelp: "Only your team sees this.",
    namePlaceholder: "e.g. Opens the day before",
    on: "Turned on",
    onHelp: "When this is off, the rule doesn't keep any days closed.",
  },
  services: {
    title: "Services",
    body: "The rule is only for the services that you tick.",
    legend: "Services with this rule",
    none: "Add a service to your booking page first.",
  },
  who: {
    title: "Who it's for",
    body: (customer: string) => `Everyone, or only some ${customer} groups.`,
    everyone: "Everyone",
    groups: "Some groups",
    legend: "Groups",
    groupsHelp: (customers: string) =>
      `${customers} who book without a group follow this rule too, unless you only tick groups that have their own hours.`,
  },
  timing: {
    title: "When days open",
    body: "Times are in your own time zone.",
    how: "How days open",
    daily: "One day at a time",
    weekly: "A week at a time",
    dayOpens: "Each day opens",
    at: "At",
    skipWeekends: "Don't open days at the weekend",
    skipWeekendsHelp: "Days that would open on a Saturday or Sunday open on the Friday before.",
    every: "Every",
    weekOpens: "Open",
  },
  preview: {
    title: (customers: string) => `When ${customers} can book`,
    open: "Open",
    opens: (when: string) => `Opens ${when}`,
    newNote:
      "When you save, days that haven't opened yet close for online booking straight away. Bookings that people have already made stay.",
    editNote: "Days that are already open stay open.",
    tooShort: (days: number) =>
      `Your booking rules only let people book ${days} days ahead. The end of each week stays closed until then.`,
    noTime: "Enter a time to see when days open.",
  },
  errors: {
    name: "Give the rule a name",
    nameLong: "Use 80 letters or fewer",
    services: "Choose at least one service",
    servicesMax: (max: number) => `Choose ${max} services or fewer`,
    groups: "Choose at least one group, or choose everyone",
    groupsMax: (max: number) => `Choose ${max} groups or fewer`,
    time: "Enter a time like 17:00",
  },
};

/** How we say when days open, wherever it shows: settings, the calendar, the overview, a service and the booking page. */
export const openingWords = {
  nextWeek: "next week (Monday to Sunday)",
  weekAfterNext: "the week after next",
  weeksAway: (weeks: number) => `the week ${weeks} weeks from now`,
  sameDay: "the same day",
  dayBefore: "the day before",
  daysBefore: (days: number) => `${days} days before`,
  weekly: (weekday: string, time: string, week: string) =>
    `Every ${weekday} at ${time}, we open ${week} for booking.`,
  daily: (time: string, when: string) => `Each day opens for booking at ${time} ${when}.`,
  weekendsDayBefore: "Saturday, Sunday and Monday all open on the Friday.",
  weekends: "Days that would open at the weekend open on the Friday before.",
  today: (time: string) => `today at ${time}`,
  tomorrow: (time: string) => `tomorrow at ${time}`,
  yesterday: (time: string) => `yesterday at ${time}`,
  onDate: (date: string, time: string) => `${date} at ${time}`,
  everyone: "Everyone",
  noGroups: "No groups",
  noServices: "No services",
  state: {
    open: "Open",
    scheduled: "Not open yet",
    moved: "Time changed",
    held: "Kept closed",
  },
  /** Links from a service to these settings. */
  settingsLink: "Change when bookings open",
};

/** Changing when one day opens: buttons in settings, on the calendar and on the overview. */
export const openingControls = {
  openNow: "Open now",
  keepClosed: "Keep closed",
  closeAgain: "Close again",
  change: "Change time",
  undo: "Undo",
  backToRule: "Go back to the rule",
  backToRuleAt: (when: string) => `Go back to the rule (${when})`,
  done: {
    opened: "Open for booking",
    closed: "Closed until you open it",
    moved: "Opening time changed",
    reset: "Back to the rule",
  },
  heading: {
    closed: "Closed until you open it",
    openSince: (when: string) => `Open since ${when}`,
    opens: (when: string) => `Opens ${when}`,
  },
  note: {
    closed: (by: string | null) => (by ? `${by} is keeping it closed` : "You chose to keep it closed"),
    openedEarly: (by: string | null, when: string) =>
      `${by ? `${by} opened it early` : "Opened early"}. The rule would open it ${when}.`,
    moved: (by: string | null, when: string) =>
      `${by ? `${by} changed the time` : "The time was changed"}. The rule would open it ${when}.`,
  },
  panel: {
    freeNow: "Free times",
    freeLater: "Free times when it opens",
    stillFree: (day: string) => `Still free ${day}`,
    changeTitle: "Change when it opens",
    footnote: "This doesn't change the rule. To change every day, edit the rule in Settings.",
  },
  fields: {
    question: "When should it open?",
    day: "Day",
    time: "Time",
    save: "Save time",
    tooLate: "Choose a time before the day ends",
    onlyThisDay: "Only this day",
    onlyThisDayHelp: "Leave this unticked to change every day that opens at the same time.",
  },
};

/** The row above the calendar that shows which days are open for online booking. */
export const calendarOpening = {
  label: "When days open for online booking",
  noTimes: "No free times",
  open: "Open",
  closed: "Kept closed",
  opensToday: (time: string) => `Opens ${time}`,
  opensOn: (weekday: string, time: string) => `${weekday} ${time}`,
  chip: (rule: string, date: string, state: string) => `${rule}, ${date}: ${state}`,
};

/** The overview's card about the next day that opens. */
export const nextOpening = {
  days: (first: string, last: string) => `${first} to ${last}`,
  closed: (days: string, several: boolean, customers: string) =>
    `${days} ${several ? "are" : "is"} closed. ${customers} can't book online until you open ${several ? "them" : "it"}.`,
  opens: (days: string, several: boolean, when: string) =>
    `${days} ${several ? "open" : "opens"} for booking ${when}`,
  stillFree: (count: number, day: string) => `${count} still free ${day}`,
  willOpen: (count: number) => `${count} ${count === 1 ? "time" : "times"} will open`,
};

/** Settings, Customer groups. */
export const groupSettings = {
  add: "New group",
  title: "Your groups",
  exampleTitle: "What a group looks like",
  body: "To add someone to a group, open their profile. A group with its own hours can only book those hours.",
  exampleName: "Members",
  exampleBody: "They have their own hours and prices",
  ownHours: "Own hours only",
  off: "Off",
  edit: (name: string) => `Edit ${name}`,
  delete: (name: string) => `Delete ${name}`,
  empty: {
    title: "No groups yet",
    body: (customers: string) =>
      `Everyone can book the same hours and services. Add a group when some ${customers} need their own.`,
  },
  remove: {
    title: (name: string) => `Delete ${name}?`,
    body: (bookings: string) =>
      `If any hours, services or ${bookings} use this group, we turn it off instead.`,
    confirm: "Delete group",
    done: "Group removed",
  },
  form: {
    newTitle: "New group",
    editTitle: (name: string) => `Edit ${name}`,
    body: (customers: string) => `Give some ${customers} their own hours or services.`,
    create: "Add group",
    save: "Save",
    created: "Group added",
    saved: "Group saved",
    name: "Name",
    namePlaceholder: "e.g. Members",
    description: "Description",
    descriptionHelp: "People see this when they choose their group while booking.",
    ownHours: "Can only book their own hours",
    ownHoursHelp:
      "They only see the hours that you give this group. People can't choose it themselves, so you add them.",
    on: "Turned on",
    nameMissing: "Give the group a name",
  },
};

/** Settings, Questions. */
export const questionSettings = {
  add: "New question",
  title: "Your questions",
  body: "We ask these after people pick a time. We always ask for their name and email.",
  empty: {
    title: "No extra questions",
    body: "We ask your questions after people pick a time. Start with one of these, or write your own.",
  },
  starters: ["How did you hear about us?", "Vehicle registration", "Anything we should know?"],
  filter: {
    label: "Show questions for",
    all: "Every question",
    allServices: "Asked for all services",
  },
  allServices: "All services",
  oneService: "A service",
  required: "Must be answered",
  off: "Off",
  moveUp: (question: string) => `Move “${question}” up`,
  moveDown: (question: string) => `Move “${question}” down`,
  edit: (question: string) => `Edit “${question}”`,
  delete: (question: string) => `Delete “${question}”`,
  remove: {
    title: "Delete this question?",
    body: (bookings: string) => `Answers that people have already given stay on their ${bookings}.`,
    confirm: "Delete question",
    done: "Question deleted",
  },
  form: {
    newTitle: "New question",
    editTitle: "Edit question",
    body: "Keep it short. Most people answer on their phone.",
    create: "Add question",
    save: "Save",
    created: "Question added",
    saved: "Question saved",
    question: "Question",
    questionPlaceholder: "e.g. How did you hear about us?",
    hint: "Hint",
    kind: "Kind of answer",
    askFor: "Ask for",
    choices: "Choices",
    choicesHelp: "Put each one on its own line.",
    choicesPlaceholder: "Piano\nGuitar\nVoice",
    required: "People must answer",
    requiredHelp: "They can't book online without an answer. Your team can skip it.",
    sensitive: "Private answer",
    sensitiveHelp:
      "Turn this on for health or personal details. We never email the answers or share them with AI, and your team has to click to see them.",
    on: "Turned on",
    questionMissing: "Write the question",
  },
};

/** Settings, Get found: being listed on bookanything's Explore page. */
export const listingSettings = {
  loading: "Loading your listing",
  listing: {
    title: "Your listing",
    body: "Explore is where people search bookanything by service, place and time. They can book you from there.",
    show: "Show my business on Explore",
    showHelp: "You don't pay extra for the bookings that you get from it.",
    on: "Listed",
    off: "Not listed",
    category: "Category",
    categoryHelp:
      "Choose the main thing that people book with you. It decides which searches you show up in.",
    categoryLocked: "You can choose this when your plan includes Explore.",
    categoryPlaceholder: "Choose a category",
    findMine: "Find my business on Explore",
    browse: "Look at Explore",
  },
  upgrade: {
    title: "Included in the Growing and Busy plans",
    body: "You don't pay extra for the bookings that you get from it.",
    action: "See plans",
  },
  done: {
    listed: (name: string) => `${name} is on Explore`,
    removed: "Your business is no longer on Explore",
    category: "Category saved",
  },
  place: {
    title: "Where you are",
    body: "We use your address to show you to people who search nearby.",
    found: "You're on the map",
    foundHelp: (precision: string | undefined) => {
      if (precision === "address") return "We found your street address.";
      if (precision === "postcode") return "We found the area of your Eircode or postcode.";
      if (precision === "city") return "We found your town or city.";
      return "We found your address.";
    },
    foundChip: "Found",
    checking: "We're looking for your address on the map",
    checkingHelp: "This usually takes a minute or two. You can list your business now.",
    checkingChip: "Checking",
    notFound: "We couldn't find your address",
    notFoundHelp: "Check it in General settings. A street and a town, or an Eircode, works best.",
    missing: "Add your address",
    missingHelp: "Without it, you won't show up when people search by place.",
    action: "Open General settings",
  },
};

/** Settings, AI apps: who may use their own AI app with the business, and what it may do. */
export const aiAppSettings = {
  unavailable: {
    title: "Your own AI apps",
    heading: "Not ready yet",
    body: "You can't connect your own AI app to bookanything yet.",
    bodyWithAssistant:
      "You can't connect your own AI app to bookanything yet. The assistant in your dashboard works as usual.",
  },
  ownerOnly: "Only an owner can change this.",
  access: {
    title: "Who can use an AI app here",
    body: "The app can only do what that person can do here.",
    chip: { admins: "On for owners and admins", team: "On for the whole team", off: "Off" },
    admins: "Owners and admins",
    adminsHelp: "Staff can't use an AI app here.",
    team: "Everyone on the team",
    teamHelp: "Staff can only use it for their own calendar and the customers on it.",
    off: "Nobody",
    offHelp: "This stops every AI app.",
    offHelpWithAssistant: "This stops every AI app. The assistant in your dashboard still works.",
    saved: "Saved who can use an AI app",
  },
  approval: {
    title: "Changes that need your OK",
    body: "When an AI app wants to change something, it sends a link and the person approves the change here. Turn on the changes that they can approve in the AI app instead.",
    note: (bookings: string) =>
      `A change to several ${bookings} at once always needs approval here. The activity log shows every change that an AI app makes, with the app's name.`,
    records: "Notes and customer details",
    recordsHelp: (bookings: string, customers: string) =>
      `Writing notes on ${bookings}, and adding and editing ${customers}.`,
    bookings: "New and moved bookings",
    bookingsHelp: (bookings: string) =>
      `Adding and moving ${bookings}, approving requests, marking who came and who paid, and sending payment links.`,
    timeOff: "Time off and closed days",
    timeOffHelp: "Adding time off and closed days, and removing them.",
    cancellations: "Cancellations",
    cancellationsHelp: (bookings: string) =>
      `Cancelling ${bookings} and saying no to requests. This can give customers a refund.`,
    settings: "Opening hours, services and offers",
    settingsHelp: "Changing hours, prices and how long services take, and pausing offers.",
    turnedOn: "People can now approve these in their AI app",
    turnedOff: "These need approval here again",
  },
  connect: {
    title: "Connect your AI app",
    address: "Address to give your AI app",
    addressHelp:
      "In your AI app, add a custom connector and paste this address. Then sign in and approve it. It works for every business that you belong to.",
    guide: "Steps for Claude and ChatGPT",
    requests: "Changes waiting for your OK",
    apps: "Your connected apps",
  },
};

/** Settings, Payments. */
export const paymentSettings = {
  connecting: {
    title: "Connecting your Stripe account",
    body: "This takes a moment.",
  },
  result: {
    connected: "Connected",
    notConnected: "Stripe isn't connected",
  },
  /** Seen only on a test server with no payments at all. */
  notReady: {
    title: "Online payments aren't ready yet",
    body: "You can't take card payments here yet.",
    label: "People can still book",
    help: "Your services can be free, or people can pay you in person.",
  },
  /** Seen only on a test server with pretend payments. */
  test: {
    title: "Test payments",
    body: "This is a test site, so no real money moves.",
    label: "Try a payment",
    help: "Book a paid service on your booking page. You'll see a pretend payment page where you can pay or cancel.",
    chip: "Test",
  },
  connect: {
    title: "Get paid online",
    body: "Take a deposit or the full price when people book. They can pay by card, Apple Pay or Google Pay.",
    label: "Stripe takes the payments for you",
    help: "It takes about five minutes to set up. You'll need your bank details and ID.",
    helpWithChoice: "Use a Stripe account that you already have, or create a new one.",
    chip: "Not connected",
    ownerOnly: "Only an owner can connect Stripe.",
    startLabel: "Set up Stripe",
    startHelp: "We take you to Stripe's website, then bring you back here.",
    start: "Connect Stripe",
  },
  choices: {
    existing: {
      title: "I already have a Stripe account",
      text: "Sign in to Stripe and choose the account to use. Nothing in that account changes.",
    },
    create: {
      title: "Create a Stripe account for me",
      text: "This takes about five minutes. You'll need your bank details and ID.",
    },
  },
  account: {
    title: "Stripe is connected",
    body: "The money goes straight to your own Stripe account.",
    ready: "You can take payments",
    readyHelp: "When a booking is cancelled, we send any refund for you. Your booking rules decide how much.",
    readyChip: "Connected",
    waiting: "You can't take payments yet",
    waitingReview: "Stripe is checking your details. This usually takes a few minutes.",
    waitingInStripe: "Sign in to Stripe and finish setting up your account.",
    waitingSetup: "Finish setting up Stripe to start taking payments.",
    waitingChip: "Not finished",
    name: "Stripe account",
    nameHelp: "This is the account that you already had.",
    details: "Bank details and payouts",
    detailsHelp: "You see and change these in Stripe.",
    open: "Open Stripe",
    update: "Update Stripe details",
    finish: "Finish setting up",
  },
  disconnect: {
    label: "Disconnect Stripe",
    help: "You stop taking online payments. Services that people must pay for online disappear from your booking page.",
    button: "Disconnect",
    confirmTitle: "Disconnect Stripe?",
    /** Two kinds of account: one that the owner already had, and one that we created for them. */
    warning: (business: string, existing: boolean) =>
      `${business} will stop taking online payments. Services that people must pay for online will disappear from your booking page. ` +
      (existing
        ? "We'll no longer have access to your Stripe account. Nothing else in it changes."
        : "The Stripe account stays yours, and you can still refund the payments in it."),
    confirm: "Disconnect Stripe",
    done: "Stripe is disconnected",
  },
  how: {
    title: "What it costs",
    fee: "We don't take a cut",
    feeHelp: "You only pay Stripe's usual card fee on each payment.",
    money: "The money goes to you",
    moneyHelp: "It goes to your own Stripe account. People see your business name on their bank statement.",
  },
  /** How connecting an account ended, when Stripe sends the owner back to us. */
  outcome: {
    connected: "Your Stripe account is connected.",
    denied: "You didn't give us access on Stripe's page. Connect again when you're ready.",
    expired: "That Stripe link is too old or was already used. Connect again.",
    invalid: "You didn't start that Stripe link for this business. Connect again from this page.",
    forbidden: "Only an owner can connect a Stripe account.",
    alreadyConnected: "This business already has a Stripe account. Disconnect it first to use another one.",
    inUse:
      "Another business here already uses that Stripe account. Each business needs its own Stripe account.",
    currency: (theirs: string | null, ours: string | undefined) =>
      `That Stripe account pays out in ${theirs ?? "another currency"}` +
      (ours ? `, but this business charges in ${ours}` : "") +
      ". Connect an account with the same currency, or create a new one.",
    failed: "We couldn't connect your Stripe account. Try again in a minute.",
  },
};

/** Settings, Billing: the plan, how much of it is used, and the other plans. */
export const billingSettings = {
  title: "Your plan",
  ownerOnly: {
    label: "Only owners can see billing",
    help: "Ask an owner to change the plan or get an invoice. As an admin, you can change everything else in Settings.",
  },
  current: (plan: string) => `You're on ${plan}`,
  freeHelp: "You pay nothing until you get busy.",
  paidHelp: "Thank you for using bookanything.",
  manage: "Change plan or see invoices",
  seePlans: "See plans",
  /** What we show when a payment for the plan needs attention. Other states show as Stripe names them. */
  status: {
    past_due: "Payment late",
    trialing: "Free trial",
    canceled: "Cancelled",
    unpaid: "Not paid",
  } as Record<string, string>,
  usage: {
    label: (bookings: string) => `${bookings} this month`,
    freeFull: "You've reached your limit. People can't book online until next month, or until you upgrade.",
    freeClose: "You're close to the limit of the free plan.",
    extra: (bookings: string, cost: string) =>
      `You're ${bookings} over your plan this month. That adds ${cost} to your next invoice.`,
    better: (plan: string) => `${plan} would cost you no more than this.`,
    paidClose: "You're close to your plan's limit. After that, each 100 extra bookings cost EUR 2.",
  },
  notReady: "You can't change plan here yet.",
  plans: {
    title: "Other plans",
    note: "Prices don't include VAT. You pay one price however many people work there. You can cancel any time.",
    beta: "While we're in beta, paid plans are half price for the first 12 months.",
    price: (amount: string, interval: string) => `${amount} a ${interval}`,
    upgrade: (plan: string) => `Upgrade to ${plan}`,
    switch: (plan: string) => `Switch to ${plan}`,
  },
  /** Shown only when the server can't tell us the prices. */
  fallback: {
    free: {
      name: "Free",
      features: [
        "100 bookings a month",
        "As many staff as you like",
        "“Powered by bookanything” on your page",
        "Text reminders for 9c each, once you add a card",
      ],
    },
    pro: {
      name: "Growing",
      features: [
        "1,000 bookings a month",
        "EUR 2 for each 100 extra bookings",
        "No “Powered by bookanything” on your page",
      ],
    },
    business: {
      name: "Busy",
      features: ["Everything in Growing", "10,000 bookings a month", "We answer your questions first"],
    },
  },
};

/** Settings, Billing: text reminders. */
export const textReminders = {
  title: "Text reminders",
  send: "Send a text with each reminder",
  newHelp: (price: string) =>
    `${price} a text, on any plan. We charge your card once a month. Texts stop when they reach the monthly limit that you set here.`,
  help: (price: string, card: string) => `${price} a text. We charge ${card} once a month.`,
  limit: "Monthly limit for texts",
  addCard: "Add a card",
  savingCard: "Saving card",
  changeCard: "Change card",
  card: (brand: string, last4: string) => `your ${brand} card ending ${last4}`,
  plainCard: (last4: string) => `your card ending ${last4}`,
  failed: {
    title: "We've stopped your texts because a payment didn't go through",
    help: "Add a card that works and your texts start again straight away. Email reminders still go out.",
    action: "Add a new card",
  },
  thisMonth: (count: string, one: boolean, cost: string) =>
    `${count} ${one ? "text" : "texts"} this month, ${cost}`,
  limitHelp: "When you reach your limit, texts stop until next month.",
  save: "Save limit",
};

/** AI credits: the card in Billing, and the notice beside AI features when they run low. */
export const aiCredits = {
  title: "AI credits",
  body: (uses: string) =>
    `You get credits each month for ${uses}. Bigger jobs use more of them. Credits that you don't use don't carry over.`,
  noModel: "AI isn't connected here, so AI features use simple built-in answers. These are free.",
  meter: "AI credits this month",
  left: (left: string) => `${left} credits left`,
  resets: (left: string, date: string) => `${left} left. You get new credits on ${date}.`,
  overage: "We charge for any that you use above your limit.",
  usedUp: "You've used all your AI credits for this month.",
  usedUpNext: (date: string) => `You get new credits on ${date}.`,
  low: "You're running low on AI credits.",
  lowNext: (left: string, date: string) => `You have ${left} left until ${date}.`,
  seePlans: "See plans",
  seeUsage: "See what you've used",
  uses: {
    none: "You haven't used any AI yet this month.",
    label: "What used your credits",
    credits: "credits",
    requests: (count: number) => `${count} ${count === 1 ? "time" : "times"}`,
  },
  daily: {
    title: "Credits per day",
    view: "Show as",
    chart: "Chart",
    table: "Table",
    date: "Date",
    credits: "Credits",
    chartLabel: (days: number) =>
      `Chart of the AI credits that you used on each of ${days} days. Choose Table to read the numbers.`,
    onDay: (credits: string) => `${credits} credits`,
  },
};

/** Who can sign in: the team part of the staff page. */
export const teamPage = {
  title: "Who can sign in",
  body: "Invite people and choose what they can do.",
  bodyViewer: "Everyone on the team, and what they can do.",
  invite: "Invite",
  list: "Team members",
  rolesTitle: "What each role can do",
  you: "You",
  invited: "Invited",
  invitedOn: (date: string) => `Invited ${date}`,
  calendar: (name: string) => `Calendar: ${name}`,
  calendarFor: (person: string) => `Calendar for ${person}`,
  noCalendar: "No calendar",
  calendarLinked: "Calendar added",
  calendarUnlinked: "Calendar removed",
  roleFor: (person: string) => `Role for ${person}`,
  roleSaved: "Role changed",
  lastOwner: "Every business needs at least one owner.",
  ownRole: "You can't change your own role.",
  lastOwnerStays: "You can't remove the only owner.",
  remove: {
    button: "Remove",
    label: (person: string) => `Remove ${person}`,
    title: (person: string) => `Remove ${person}?`,
    body: "They can't sign in to this business any more. Their bookings and calendar stay.",
    confirm: "Remove person",
    done: "Removed from the team",
  },
  cancelInvite: {
    button: "Cancel invite",
    label: (email: string) => `Cancel the invite for ${email}`,
    title: (email: string) => `Cancel the invite for ${email}?`,
    body: "The link in their email stops working.",
    confirm: "Cancel invite",
    done: "Invite cancelled",
  },
};

/** The form that invites someone to the team. */
export const inviteForm = {
  title: (business: string) => `Invite someone to ${business}`,
  body: "We email them a link. They join when they sign in with this email address.",
  email: "Email",
  emailPlaceholder: "jordan@example.com",
  emailMissing: "Enter an email address like name@example.com",
  role: "Role",
  calendar: "Their calendar",
  calendarHelpStaff: (bookings: string) => `They only see the ${bookings} on the calendar that you choose.`,
  calendarHelp: "Choose the calendar that shows their own work.",
  noCalendar: "No calendar",
  send: "Send invite",
  sent: (email: string) => `We've sent an invite to ${email}`,
  seePlans: "See plans",
};

/** What each role is called and can do. */
export const teamRoles = {
  owner: {
    label: "Owner",
    summary: "Can do everything, including plans and payments.",
    can: [
      "Do everything that an admin can",
      "Connect payments and change the plan",
      "Add and remove other owners",
    ],
  },
  admin: {
    label: "Admin",
    summary: "Runs the business day to day.",
    can: [
      "Change services, hours, questions and booking rules",
      "Invite people and manage the team",
      "See reports and every calendar",
    ],
  },
  staff: {
    label: "Staff",
    summary: "Looks after their own calendar.",
    can: (bookings: string) => [
      `See the ${bookings} on their own calendar`,
      `Add, move and cancel those ${bookings}`,
      "Set their own working hours and time off",
    ],
  },
};
