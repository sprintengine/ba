/** Setting up a new business, step by step. How we write: docs/writing.md. */

export const setupPage = {
  pageTitle: "Set up your business",
  progress: "Setup steps",
  steps: ["Start", "Check", "Design", "Done"],
  stepDone: "(done)",
  back: "Back",
  skip: "Skip for now",
};

/** Step 1: describe the business, or pick a template. */
export const startStep = {
  templateMissing: "We couldn't find that example. Pick one below, or tell us about your business.",
  templateFailed: "We couldn't load that example. Try again.",
  welcome: "Welcome",
  welcomeName: (firstName: string) => `Welcome, ${firstName}`,
  title: "Let's set up your booking page",
  intro:
    "Tell us about your business. We'll fill in your services, prices, opening hours and questions. You check it all before customers can see it.",
  describe: "Describe your business",
  recommended: "Easiest",
  describeHelp: "Write a sentence or two. AI fills in the details, and you can change any of them.",
  templates: "Or start from a ready-made example",
  loadingTemplates: "Loading examples",
  templatesError: "We couldn't load the examples.",
  templatesErrorHelp: "You can still describe your business above.",
  tryAgain: "Try again",
  blank: "Something else?",
  blankHelp: "Start with a simple, empty setup",
};

/** The page where the owner writes about the business. */
export const describeStep = {
  title: "Describe your business",
  intro: "Say what people book, how long it takes, what it costs and when you're open.",
  about: "About your business",
  aboutPlaceholder:
    "We're a car wash with two bays in Galway. We open Mon to Sat, 8 to 6. Valets start at €40…",
  examplesTitle: "Try an example",
  examples: [
    {
      label: "Car wash",
      text: "We're Gleam Car Wash, a two-bay hand car wash in Galway. Open Monday to Saturday 8am–6pm. Exterior washes from €15, full valets from €60 with a €20 deposit, priced by car size.",
    },
    {
      label: "Physio clinic",
      text: "We are Lumen Physiotherapy, two chartered physios and two treatment rooms in Cork. Initial assessments are 60 minutes (€70), follow-ups 45 minutes (€60). Open weekdays 9–6 and Saturday mornings.",
    },
    {
      label: "Music teacher",
      text: "I run Cadence Music Studio: piano and guitar lessons for kids and adults in Limerick. 30, 45 or 60 minute lessons from €25, and a free trial lesson for new students. Weekday afternoons and Saturdays.",
    },
    {
      label: "GP practice",
      text: "We're Meadowbrook Family Practice, a GP practice with two doctors and a practice nurse. 15 minute GP consultations paid at reception, nurse appointments and blood tests. Medical card patients book morning slots.",
    },
    {
      label: "Hair salon",
      text: "We are Halcyon Hair Studio, three stylists in Dublin 8. Cuts from €35, colour from €80, blow-dries €30. Open Tuesday to Saturday 9:30–6, late opening Thursday until 8.",
    },
    {
      label: "Yoga studio",
      text: "We're Stillwater Yoga, a small studio running group classes for up to 12 people. Weekday mornings at 7 and evenings at 6:30, Saturday at 10. €14 per class, paid when booking.",
    },
  ],
  website: "Your website",
  websiteHelp: "If you have one, it helps AI to understand your business.",
  websitePlaceholder: "example.ie",
  nothingLive: "Customers won't see anything until you check it and create your business.",
  submit: "Fill in my setup",
  errors: {
    tooShort: "Tell us a little more. Say what you offer, how long it takes and what it costs.",
    tooLong: "Your description must be 4,000 letters or fewer",
    website: "Enter a web address like example.ie",
    tooMany: "You've tried this too many times. Wait a minute and try again, or start from an example.",
  },
};

/** While AI fills in the setup. */
export const fillingIn = {
  title: "Filling in your setup",
  intro: "This usually takes a few seconds. You can change everything next.",
  steps: [
    "Reading your description",
    "Adding services and prices",
    "Setting opening hours",
    "Writing questions for customers",
  ],
  stepActive: "(happening now)",
  stepDone: "(done)",
};

/** Step 2: check everything. */
export const checkStep = {
  title: "Check your business",
  intro: "Open any part to change it. You can also change it later in your dashboard.",
  byAi: "Filled in by AI",
  byAiCheck: "Check the prices and hours.",
  template: "Example",
  fromTemplate: (template: string) => `You started from the **${template}** example.`,
  fromTemplateNoAi: (template: string) =>
    `AI isn't available right now, so we started you from the **${template}** example.`,
  startOver: "Start over",
  startOverTitle: "Start over?",
  startOverBody: "You'll lose this setup and every change that you made to it.",
  startOverConfirm: "Delete and start over",
  summary: "Summary",
  toFix: (count: number) => `${count} to fix`,
  thingsToFix: (count: number) => (count === 1 ? "1 thing to fix" : `${count} things to fix`),
  toFixFirst: (count: number) => (count === 1 ? "Fix 1 thing first" : `Fix ${count} things first`),
  andMore: (count: number) => `and ${count} more`,
  fix: "Fix",
  ready: "Ready to create",
  counts: (count: number, resources: string, services: number, questions: number) =>
    `${count} ${resources} · ${services} ${services === 1 ? "service" : "services"} · ${questions} ${questions === 1 ? "question" : "questions"}`,
  create: "Create business",
  checkingAddress: "Checking your web address…",
  goesLive: "Customers can book right away. You can change anything later.",
};

/** The small picture of the booking page. */
export const pagePreview = {
  title: "How your booking page will look",
  noName: "Your business",
  noServices: "No services yet",
  noServiceName: "Service with no name",
  more: (count: number) => `+${count} more`,
  bookNow: "Book now",
  book: (aBooking: string) => `Book ${aBooking}`,
};

/** "Your business" on the check page. */
export const businessPart = {
  title: "Your business",
  summary: "Your name, web address and the words that customers see.",
  name: "Business name",
  namePlaceholder: "Lumen Physiotherapy",
  description: "Short description",
  descriptionHelp: "This shows at the top of your booking page.",
  timezone: "Time zone",
  timezoneHelp: "We use this for your opening hours and bookings.",
  timezonePlaceholder: "Choose a time zone",
  timezoneSearch: "Search cities…",
  deviceTimezone: (zone: string) => `Your device uses ${zone}.`,
  useDeviceTimezone: "Use this one",
  currency: "Currency",
  currencyHelp: "We use this for your prices and payments.",
  currencyPlaceholder: "Choose a currency",
  colour: "Brand colour",
  colourHelp: "We use this for the buttons on your booking page.",
  words: "Your own words",
  wordsToFix: "· something to fix",
  wordsHelp:
    "Use the words that your customers use. A physio might say **patients** and **appointments**. A car wash might say **bays**.",
  whatPeopleBook: "Who or what people book",
  whoBooks: "Who books",
  bookingWord: "What you call a booking",
  one: (label: string) => `${label}, for one`,
  many: (label: string) => `${label}, for more than one`,
  example: "Example",
  exampleTitle: (booking: string) => `New ${booking} from Alex Morgan`,
  exampleBody: (x: {
    aCustomer: string;
    service: string | undefined;
    resource: string;
    bookings: string;
    count: number;
    resources: string;
  }) =>
    `${x.aCustomer} booked ${x.service ? `${x.service} ` : ""}with ${x.resource}. You have 8 ${x.bookings} today across ${x.count} ${x.resources}.`,
  yourFirst: (resource: string) => `your first ${resource}`,
};

/** The web address box. */
export const webAddress = {
  label: "Your web address",
  checking: "Checking your web address",
  free: (address: string) => `You can have this one. Customers will book at ${address}`,
  willBe: (address: string) => `Customers will book at ${address}`,
  cantCheck: "We can't check this address right now. We'll check it when you create your business.",
  taken: "Someone else has this web address",
  justTaken: "Someone else just took this web address. Try another one.",
  matchName: "Use my business name",
  tryThis: "Try",
};

/** Staff, rooms and equipment on the check page. */
export const resourcesPart = {
  summaryEmpty: "The people, rooms or equipment that customers book.",
  summary: (counts: string) => `${counts}, each with their own hours.`,
  empty: "Add the people, rooms or equipment that customers book.",
  noName: (resource: string) => `No name yet (${resource})`,
  name: "Name",
  kind: "Type",
  howMany: "How many people",
  howManyHelp: "At the same time",
  counted: {
    person: ["person", "people"],
    space: ["room", "rooms"],
    equipment: ["piece of equipment", "pieces of equipment"],
  } satisfies Record<string, [string, string]>,
  add: (resource: string) => `Add ${resource}`,
  remove: (name: string) => `Remove ${name}`,
};

/** Opening hours for one person or room. */
export const hoursPart = {
  title: "Weekly hours",
  copyMonday: "Copy Monday to all weekdays",
  useForAll: (resources: string) => `Use for all ${resources}`,
  opens: (day: string) => `${day} opens`,
  closes: (day: string) => `${day} closes`,
  addTime: (day: string) => `Add another time on ${day}`,
  removeTime: (start: string, end: string, day: string) => `Remove ${start} to ${end} on ${day}`,
  groupsOnly: (groups: string) => `${groups} only`,
  groupsOnlyHelp: "Only these customers can book this time",
  closed: "Closed",
  none: "No opening hours",
  shortDays: { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun" },
  days: {
    1: "Monday",
    2: "Tuesday",
    3: "Wednesday",
    4: "Thursday",
    5: "Friday",
    6: "Saturday",
    7: "Sunday",
  },
};

/** Services on the check page. */
export const servicesPart = {
  title: "Services",
  summaryEmpty: "What customers can book.",
  summary: (count: number) =>
    count === 1 ? "Customers can book 1 service." : `Customers can book ${count} services.`,
  empty: "Add at least one service so that customers have something to book.",
  noName: "Service with no name",
  needsApproval: "You accept each booking",
  add: "Add service",
  remove: "Remove service",
  newName: "New service",
};

/** One service, opened up. */
export const serviceDetails = {
  name: "Name",
  category: "Category",
  categoryPlaceholder: "Treatments",
  payment: "How customers pay",
  duration: "How long it takes",
  price: "Price",
  setByOptions: "Set by each option",
  minutes: "min",
  deposit: "Deposit",
  depositHelp: (rest: string) => `Customers pay this online. They pay the other ${rest} in person.`,
  approve: "Accept each booking yourself",
  approveHelp: "A booking isn't confirmed until you accept it.",
  whoCanBook: "Who can book",
  whoCanBookHelp: "Leave these unticked to let everyone book.",
  noGroupName: "Group with no name",
  more: "More settings",
  moreHint: "Description, group size and gaps between bookings",
  description: "Description",
  groupSize: "Group size",
  groupSizeHelp: "People at each time",
  gapBefore: "Gap before",
  gapAfter: "Gap after",
  startEvery: "Start times every",
  startEveryHelp: "Leave empty and we'll choose",
};

export const optionsPart = {
  title: "Options",
  help: "Customers pick one, like a car size or a lesson length. Each has its own time and price.",
  add: "Add",
  namePlaceholder: "Option name",
  name: (n: number) => `Option ${n} name`,
  duration: (n: number) => `Option ${n} length in minutes`,
  price: (n: number) => `Option ${n} price`,
  remove: (name: string | number) => `Remove option ${name}`,
};

export const addonsPart = {
  title: "Extras",
  help: "Customers can add these if they want, like a wax or 15 more minutes.",
  add: "Add",
  namePlaceholder: "Name of the extra",
  name: (n: number) => `Extra ${n} name`,
  minutes: (n: number) => `Extra ${n} added minutes`,
  price: (n: number) => `Extra ${n} price`,
  remove: (name: string | number) => `Remove extra ${name}`,
};

/** Which people, rooms or equipment a service uses. */
export const needsPart = {
  title: "Who or what it needs",
  help: (resource: string) =>
    `Each booking uses one ${resource} from every list below, unless you ask for more.`,
  add: "Add",
  addFirst: (resources: string) => `Add ${resources} first. Then choose which ones this service uses.`,
  none: (resources: string) => `You haven't chosen any ${resources} yet.`,
  name: (n: number) => `List ${n} name`,
  remove: (name: string | number) => `Remove list ${name}`,
  chooseFrom: (name: string) => `${name}: choose from`,
  list: "List",
  noName: "No name",
  customerChooses: "Customer chooses",
  needs: "Needs",
  atOnce: "at once",
  shown: "Customers pick when they book",
};

/** Groups of customers. */
export const groupsPart = {
  title: (customer: string) => `${customer} groups`,
  summaryEmpty: "Optional. Everyone books the same way.",
  help: (customers: string) =>
    `Use groups to show some ${customers} different services or times. A group could be members, new students or medical card holders.`,
  noName: "No name",
  name: "Group name",
  description: "Group description",
  descriptionPlaceholder: "Description (optional)",
  ownTimesOnly: "Can only book times kept for this group",
  removeOne: (name: string) => `Remove ${name}`,
  thisGroup: "this group",
  remove: "Remove",
  add: "Add group",
  newName: "New group",
};

/** Questions that customers answer when they book. */
export const questionsPart = {
  title: "Questions for customers",
  summaryEmpty: "Optional. Ask for anything that you need to know before you see the customer.",
  summary: (count: number) =>
    count === 1
      ? "Customers answer 1 question when they book."
      : `Customers answer ${count} questions when they book.`,
  noName: "Empty question",
  mustAnswer: "Must answer",
  canSkip: "Can skip",
  onlyFor: (service: string) => `Only for ${service}`,
  allServices: "All services",
  question: "Question",
  questionPlaceholder: "What would you like help with?",
  helpText: "Extra help",
  answerType: "Type of answer",
  askFor: "Ask for",
  choices: "Choices",
  choice: (n: number) => `Choice ${n}`,
  removeChoice: (name: string | number) => `Remove choice ${name}`,
  addChoice: "Add choice",
  required: "Must answer",
  requiredHelp: "Customers can't book until they answer.",
  private: "Private answer",
  privateHelp:
    "Turn this on for health or personal details. We never email the answers or share them with AI, and your team has to click to see them.",
  remove: "Remove question",
  add: "Add question",
  starterChoices: ["Option 1", "Option 2"],
};

/** What we say when something on the check page needs fixing. */
export const setupErrors = {
  businessName: "Enter your business name",
  webAddress: "Choose a web address",
  word: "Enter a word",
  industry: "Choose a type of business",
  timezone: "Choose a time zone",
  timezoneUnknown: "We don't know this time zone. Choose one from the list.",
  currency: "Choose a currency",
  locale: "Choose a language and country, like en-IE",
  country: "Enter a two-letter country code, like IE",
  colour: "Enter a colour code like #4f46e5",
  price: "Enter a price",
  empty: "Fill this in",
  oddLetters: "Some of these letters won't work. Type it again.",
  between: (min: number, max: number) => `Enter a number from ${min} to ${max}`,
  time: "Enter a time like 09:00",
  closeAfterOpen: "The closing time must be after the opening time",
  groupTwice: "Two groups are the same. Remove one.",
  groupName: "Enter a name for this group",
  groupNameUsed: "Another group has this name",
  groupMissing: "This uses a group that you removed. Choose another one.",
  resourceTwice: "Two of these are the same. Remove one.",
  tooManyResources: (max: number) => `You can add up to ${max}`,
  resourceKind: "Choose a type",
  resourceName: (resource: string) => `Enter a name for this ${resource}`,
  tooManyServices: (max: number) => `You can add up to ${max} services`,
  serviceName: "Enter a name for this service",
  serviceNameUsed: "Another service has this name",
  duration: "Enter a time between 5 minutes and 24 hours",
  payment: "Choose how customers pay",
  location: "Choose where it happens",
  tooManyOptions: (max: number) => `You can add up to ${max} options`,
  optionName: "Enter a name for this option",
  minutes: (min: number, max: number) => `Enter ${min} to ${max} minutes`,
  tooManyExtras: (max: number) => `You can add up to ${max} extras`,
  extraName: "Enter a name for this extra",
  tooManyNeeds: (max: number) => `You can add up to ${max} lists`,
  oneCustomerChoice: "Customers can only choose from one list",
  needsName: "Enter a name for this list",
  chooseOne: (resource: string) => `Choose at least one ${resource}`,
  resourceMissing: "This uses something that you removed. Choose again.",
  notEnough: (count: number) => `Choose at least ${count} from the list`,
  question: "Enter the question",
  answerType: "Choose a type of answer",
  serviceMissing: (service: string) => `There's no service called "${service}". Choose another one.`,
};

/** Names for the list of things to fix. */
export const setupFieldNames = {
  fields: {
    name: "Name",
    slug: "Web address",
    timezone: "Time zone",
    currency: "Currency",
    description: "Description",
    durationMinutes: "How long it takes",
    priceCents: "Price",
    depositCents: "Deposit",
    paymentMode: "Payment",
    capacity: "How many people",
    category: "Category",
    label: "Question",
    options: "Choices",
    serviceName: "Service",
    kind: "Type",
    quantity: "How many",
    resourceKeys: "Who or what it needs",
    startTime: "Opening time",
    endTime: "Closing time",
    helpText: "Extra help",
  },
  business: {
    name: "Business name",
    description: "Short description",
    "branding.primaryColor": "Brand colour",
  },
  parts: { options: "Option", addons: "Extra", requirements: "List" },
  service: (n: number) => `Service ${n}`,
  group: (n: number) => `Group ${n}`,
  question: (n: number) => `Question ${n}`,
  services: "Services",
  groups: "Customer groups",
  questions: "Questions",
  word: (word: string) => `Your own words · ${word}`,
  words: {
    resource: "who or what people book",
    resources: "who or what people book",
    customer: "who books",
    customers: "who books",
    booking: "what you call a booking",
    bookings: "what you call a booking",
  },
};

/** Step 3: how the booking page looks. */
export const lookStep = {
  title: "Your booking page",
  intro: (address: string) =>
    `Customers book at **${address}**. Pick a style. You can change it later in Settings, under Branding.`,
  use: "Use this style",
};

/** Step 3 when the business gets a whole website. */
export const websiteStep = {
  title: "Your website",
  intro: (address: string) =>
    `Customers will find you at **${address}**. Pick a style, or let AI design it for you. You can change everything later.`,
  designWithAi: "Design it with AI",
  madeByAi: "Your new design is ready",
  madeForYou: "Your new design is ready",
  preview: "Preview",
  previewLabel: "Website preview",
  publish: "Publish my website",
  published: "Your website is online",
};

/** Step 4: done. */
export const doneStep = {
  title: (business: string) => `${business} is ready for bookings`,
  intro: "Share your link so that customers can book.",
  address: "Your booking page",
  copy: "Copy link",
  copied: "Copied",
  linkCopied: "Link copied",
  linkCopiedSpoken: "The link is copied",
  copyFailed: "We couldn't copy the link. Select it and copy it yourself.",
  open: "Open booking page",
  dashboard: "Go to dashboard",
  dashboardHelp: "There you can invite your team, change your hours and add days off.",
  payments: {
    offTitle: "You can't take online payments yet",
    offBody:
      "Online payments aren't set up on this website. Until they are, customers can't see services that they must pay for online.",
    offOthers: "They can still book services that are free or paid in person.",
    readyTitle: "You can take payments",
    readyBody: "Customers can pay online when they book.",
    connected: "Connected",
    testMode: "Test mode",
    testReadyBody: "This is a test site, so you don't need a Stripe account. Payments use a test page.",
    testBody: "This is a test site, so you don't need a Stripe account.",
    settings: "Payment settings",
    title: "Take payments and deposits online",
    needed: "Needed for paid services",
    connectOrCreate:
      "Connect your Stripe account, or create one in about five minutes. The money goes to your own Stripe account.",
    connect:
      "Set up a Stripe account so that customers can pay when they book. It takes about five minutes. The money goes to your own Stripe account.",
    setUp: "Set up payments",
  },
};
