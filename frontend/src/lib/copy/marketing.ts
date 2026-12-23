/**
 * The words on the home page, the pricing page and the parts that marketing pages share. How we write:
 * docs/writing.md. Prices and limits come from components/marketing/plans.ts, so they are passed in here.
 */

// ---------------------------------------------------------------- Said in more than one place

export const promises = {
  euStorage: "Your bookings and customer data are stored in the EU",
  trustLine: "Irish-owned. Your bookings and customer data are stored in the EU.",
};

export const startForFree = "Start for free";

/** The box where an owner describes their business. */
export const describeForm = {
  label: "Describe your business",
  placeholder: "What do you do? Or paste a link",
};

/** For an owner whose kind of business isn't shown. */
export const otherBusiness = {
  title: "Don't see your business?",
  body: "If people book time with you, bookanything will work for you. Tell us what you do and we'll fill in the setup for you to check.",
  short: "Don't see your business? If people book time with you, bookanything will work for you.",
  action: "Describe your business",
  examples: [
    "Hair and beauty salons",
    "Fitness classes",
    "Tutors",
    "Dog groomers",
    "Photo studios",
    "Driving instructors",
    "Consultants",
  ],
};

export const industryCard = { action: "See an example" };

/** The box at the bottom of marketing pages. */
export const ctaBand = {
  title: "Set up your booking page today",
  body: (freeBookings: string) =>
    `It's free for ${freeBookings} bookings a month, and you don't need a card. We don't take a cut of your payments. Stripe charges its own card fee.`,
  seePricing: "See pricing",
};

export const exploreTeaser = {
  title: "Looking to book something?",
  body: "Find physios, barbers, car washes, music lessons and more near you. See free times and prices, then book online.",
  action: "Find a business",
};

export const notFound = {
  title: "Page not found",
  body: "This page doesn't exist, or it has moved.",
  action: "Find a business",
};

/** The picture that shows when someone shares a link to the website. */
export const shareImage = {
  alt: (freeBookings: string) =>
    `bookanything: online booking for your business. Free for ${freeBookings} bookings a month. We don't take a cut of your payments. Stripe charges a card fee.`,
  title: "Online booking for your business",
  subtitle: (freeBookings: string) =>
    `Free for ${freeBookings} bookings a month. We don't take a cut. Stripe charges a card fee.`,
  chips: ["Physios", "Car washes", "Music teachers", "GP practices"],
};

// ---------------------------------------------------------------- Home page

/** What search engines and browser tabs show. */
export const homeMeta = {
  title: "bookanything: online booking for your business",
  description: (freeBookings: string) =>
    `Let customers book and pay online, and see every booking in one calendar. Free for ${freeBookings} bookings a month. We don't take a cut of your payments. Stripe charges its own card fee.`,
};

/** The first screen. */
export const hero = {
  title: "Online booking for your business",
  body: (freeBookings: string, nextPrice: string) =>
    `Customers book and pay online, and you see it in your calendar. It's free for ${freeBookings} bookings a month, with as many services and staff as you need. After that, plans start at ${nextPrice} a month.`,
  noCard: "No card needed.",
  trySample: "Try a sample booking page",
  /** Read out in place of the moving picture. */
  pictureInWords:
    "This is the calendar of a clinic with three staff. A customer books a follow-up treatment for 15:30 on their phone and pays €60. The booking appears in Sam's calendar straight away. It also shows in the day's list, with the customers and in the reports. Then the owner asks their AI app to move the booking, and approves the change. The booking moves to Aoife.",
  sample: "This is a sample business with made-up customers.",
};

/** The line that an owner can paste into their AI app. */
export const agentPrompt = {
  copy: "Copy prompt",
  copied: "Copied",
  copyFailed: "We couldn't copy that. Select the text and copy it yourself.",
  and: " and ",
};

/** The moving picture of the app on the first screen. */
export const heroTour = {
  label: "A sample of the app: a customer books on a phone, and the booking appears in the calendar",
  windowNote: "Sample business, made-up customers",
  chaptersLabel: "Parts of the tour",
  chapters: { book: "A customer books", lands: "In your calendar", day: "Your day", ai: "Your AI app" },
  chaptersShort: { book: "Book", lands: "Calendar", ai: "AI app" },
  play: "Play the product tour",
  pause: "Pause the product tour",
  tryIt: "Try it: pick a time",
  yourTurn: "Your turn: pick a time on the phone",
  booked: (price: string) => `New booking, paid ${price}`,
  bookedDetail: (customer: string, time: string) => `${customer}, ${time}`,
  moved: (staff: string) => `Moved to ${staff}`,
  movedDetail: (customer: string) => `${customer} has been told`,
};

/** The sample booking page on the phone. It should say what the real booking page says. */
export const samplePhone = {
  chooseService: "Choose a service",
  serviceNote: "We'll email you to confirm. You can change or cancel online up to 24 hours before.",
  pickTime: "Pick a time",
  checkAndPay: "Check and pay",
  pay: (price: string) => `Pay ${price}`,
  payingLabel: "Paying",
  paying: (price: string) => `Paying ${price}`,
  done: "You're booked and paid",
  when: "When",
  where: "Where",
  paid: (price: string) => `You paid ${price}. You can change or cancel up to 24 hours before.`,
};

/** The sample calendar. It should say what the real calendar says. */
export const sampleCalendar = {
  customers: "Customers",
  search: "Search",
  alerts: "Alerts",
  previousDay: "Previous day",
  nextDay: "Next day",
  today: "Today",
  allPeople: "All people",
  day: "Day",
  week: "Week",
  newBooking: "New booking",
  bookings: (count: number) => `${count} bookings`,
  bookingsIn: (count: number, place: string) => `${count} bookings · ${place}`,
  notWorking: "Not working",
  gap: "Gap between bookings",
};

export const animation = { play: "Play the animation", pause: "Pause the animation" };

/** Running the business from an AI app. */
export const ai = {
  label: "AI",
  title: "Run your business by asking",
  titleEnd: "Use the AI app you already have",
  body: "Connect ChatGPT, Claude, Grok or another AI app. Then ask it to move a booking, change your hours or tell you who hasn't paid.",
  tabsLabel: "Who is using the AI app",
  tabs: { owner: "For you", customer: "For your customers" },
  owner: [
    {
      title: "Ask for what you need",
      body: "Move bookings, change your hours, add a service or see who hasn't paid. It can do most of what you can do in your dashboard.",
    },
    {
      title: "Connect your own AI app at no extra cost",
      body: "It takes a few clicks, and it's included on every plan. If you don't have an AI app, you can use our built-in assistant. It costs extra, and you buy credits for it each month.",
    },
    {
      title: "You approve the changes",
      body: "Your AI app asks before it changes anything, unless you tell it not to.",
    },
  ],
  customer: [
    {
      title: "Customers can use their AI app too",
      body: "They ask it for a time with you, and it makes the booking.",
    },
    {
      title: "The same times and prices",
      body: "Their AI app sees only what your booking page shows.",
    },
    {
      title: "They pay on a secure page",
      body: "The AI app gives them a link to pay on bookanything. The booking goes into your calendar like any other.",
    },
  ],
  sampleNote: "These are sample chats with a made-up clinic.",
  howToConnect: "How to connect your AI app",
  /** The two chats. */
  ownerChat: "Your AI app",
  customerChat: "Their AI app",
  askAnything: "Ask anything",
  ownerNotice: { title: "Two bookings moved", detail: "Both customers have been told" },
  customerNotice: {
    title: (price: string) => `New booking, paid ${price}`,
    detail: (customer: string) => `${customer}, from their AI app`,
  },
  /** One customer's booking in three steps, under the chats. */
  steps: {
    label: "How a customer books with their AI app",
    ask: "They ask their AI app",
    pay: "They pay from a secure link",
    paid: "Paid to your account",
    lands: "You see it in your calendar",
    landsDetail: (time: string, price: string) => `${time} · Paid ${price}`,
    note: "Their AI app sees the same times and prices as your booking page.",
  },
};

/** How it works, from describing the business to the first booking. */
export const howItWorks = {
  label: "How it works",
  title: "Tell us what you do",
  titleEnd: "Take bookings this afternoon",
  body: "Describe your business in a sentence, or paste a link to your website. We'll suggest your services, prices and hours. Nothing goes online until you've checked it.",
  describe: {
    title: "Describe your business",
    youWrite: "You write",
    action: "Set up my business",
  },
  draft: {
    label: "Your draft",
    title: "Check your draft",
    status: "Not online yet",
    yours: "From what you wrote",
    suggested: "Suggested for you",
    note: "Change anything you like and add your team's names. Put it online when you're happy with it.",
  },
  share: {
    title: "Share your link",
    body: "Put it on your website, Instagram or Google profile. Customers don't need an account to book.",
  },
  booked: {
    title: "A customer books and pays",
    body: "They pick a free time and pay online. The booking goes into your calendar with the right person and room. You don't have to type anything.",
  },
  after: {
    at: "After that",
    title: "Keep your calendar full",
    body: "Customers get reminders by email and text, so fewer people forget. You can charge less at quiet times, and give your regulars their own times and prices.",
  },
  /** The small pictures beside the steps. */
  pictures: {
    pay: (price: string) => `Book and pay ${price}`,
    reminder: "See you tomorrow at 15:30",
    reminderSent: "Sent to Rory",
    members: "Members",
    membersDetail: "Their own times and prices",
  },
};

/** Sample calendars for different kinds of business. */
export const examples = {
  label: "Examples",
  title: "For any kind of booking",
  body: "If people book time with you, you can use bookanything. Add as many services as you need.",
  kinds:
    "Haircuts, physio, car washes, piano lessons, GP visits, dog grooming, driving lessons, tattoos, massages, tutoring.",
  tabsLabel: "Kinds of business",
  /** The tabs, and what each photo shows. */
  cards: {
    hairSalon: {
      label: "Hair salon",
      shape: "Three hairdressers, three chairs",
      types: "Cuts, colour, highlights and more",
      alt: "A hairdresser cutting a customer's hair in a bright salon",
    },
    gpPractice: {
      label: "GP practice",
      shape: "Two GPs, a nurse, three rooms",
      types: "Seven kinds of appointment",
      alt: "A GP talking with a patient across a desk in a consulting room",
    },
    carWash: {
      label: "Car wash",
      shape: "One person, one yard",
      types: "Wash, polish, full valet",
      alt: "A man polishing a dark car by hand outside a unit",
    },
    physio: {
      label: "Physio clinic",
      shape: "Three physios, three rooms and a gym",
      types: "Assessments, treatment, rehab",
      alt: "A physiotherapist guiding a customer's arm through a shoulder stretch",
    },
    musicTeacher: {
      label: "Music teachers",
      shape: "Two teachers, two rooms",
      types: "Trial lessons, piano, guitar, exams",
      alt: "A teacher sitting beside a pupil playing the piano",
    },
  },
  heading: (kind: string) => `${kind} example`,
  about: (shape: string) => `${shape}. The bookings are made up.`,
  intro: "This is one day at this business.",
  services: (count: number) => `${count} services`,
  staff: "Who does it",
  doesThis: "Does this one",
  day: "Day",
  newBooking: "New booking",
  bookingFor: (customer: string, service: string, staff: string) => `${customer}, ${service} with ${staff}`,
  book: "Book",
  more: "See the full example",
  note: "The photos and bookings are made up. The calendar is the one that you'll use.",
};

/** Where the money goes. */
export const money = {
  label: "Payments",
  title: "The money goes straight to you",
  titleEnd: "We don't take a cut",
  body: "Customers pay into your own account with Stripe, the company that handles the card payments.",
  customerPays: { label: "Customer pays", note: "By card, Apple Pay or Google Pay." },
  weTake: { label: "We take", note: "This is the same on every plan. The money never passes through us." },
  youGet: {
    label: "Your Stripe account",
    note: (cardFee: string) =>
      `Stripe then takes its card fee, which is ${cardFee} for a standard European card. It pays you on its usual days.`,
  },
  logosLabel: "Ways to pay",
  comingSoon: "Coming soon",
  comingSoonLabel: (name: string) => `${name}, coming soon`,
  ways: {
    full: "Pay in full",
    deposit: "Pay a deposit",
    inPerson: "Pay in person",
  },
};

/** Double bookings, and how we look after the data. */
export const safety = {
  label: "Peace of mind",
  title: "No double bookings",
  titleEnd: "Customer details kept safe",
  body: "The same person, room or equipment can't be booked twice for the same time.",
  taken: (time: string) => `${time} is booked, so nobody else can take it.`,
  points: [
    {
      title: "Your customers are yours",
      body: "You own your customer list, and you can download any customer's record.",
    },
    { title: "Kept in the EU", body: "Bookings and customer details are stored in the EU." },
    { title: "Backed up every night", body: "We test the backups to make sure that they work." },
    { title: "Private answers", body: "Answers that you mark as private are never sent to an AI." },
  ],
  link: "How we look after your data",
};

/** The plans, on the home page. */
export const pricingTeaser = {
  label: "Pricing",
  title: (freeBookings: string) => `Free for ${freeBookings} bookings a month`,
  titleEnd: (nextPrice: string) => `Then from ${nextPrice} a month`,
  body: "The price depends on how many bookings you take. We never charge for each member of staff, on any plan.",
  compare: "Compare all plans",
};

export const homeFaq = {
  label: "FAQ",
  title: "Common questions",
  contact: "Have another question? Email [hello@bookanything.ie](mailto:hello@bookanything.ie).",
  cut: {
    question: "Do you take a cut of my payments?",
    answer: (cardFee: string) => [
      `No. Customers pay into your own Stripe account. Stripe charges its card fee, which is ${cardFee} for a standard European card.`,
      "We make our money from the monthly plans.",
    ],
    link: "See Stripe's prices",
  },
  pay: {
    question: "How can my customers pay?",
    answer: [
      "They can pay by card (Visa and Mastercard), Apple Pay or Google Pay. Klarna, Revolut Pay and PayPal are coming soon.",
      "You need a Stripe account to take payments online. It takes a few minutes to connect. Without one, customers can still book, and pay you when they arrive.",
    ],
  },
  account: {
    question: "Do my customers need an account?",
    answer: [
      "No. They can book without one, and change their booking from the link in their email. If they do make an account, they can see all their bookings in one place.",
    ],
  },
  payForAi: {
    question: "Do I need to pay for AI?",
    answer: [
      "No. Everything works without AI. If you already use an AI app like ChatGPT, Claude or Grok, you can connect it on every plan at no extra cost.",
      "We also have a built-in assistant. It's optional, and you buy credits for it each month.",
    ],
  },
  customerAi: {
    question: "Can customers really book with their own AI app?",
    answer: [
      "Yes. Their AI app sees the same times and prices as your booking page. They ask for a time in the chat, and pay from a secure link. You see the booking in your calendar.",
    ],
  },
  contract: {
    question: "Is there a contract?",
    answer: [
      "No. You pay for a plan month by month, and you can cancel at any time. The Free plan stays free for as long as you need it.",
    ],
  },
};

/** The last box on the home page. */
export const closing = {
  title: "Start taking bookings online",
  body: "Your booking page can be ready this afternoon. Customers can then book at any time, even when you're closed.",
  note: (freeBookings: string) =>
    `It's free for ${freeBookings} bookings a month, and you don't need a card. We don't take a cut of your payments. Stripe charges its own card fee.`,
};

// ---------------------------------------------------------------- Plans, on the home page and the pricing page

const bookingsAMonth = (bookings: string) => `${bookings} bookings a month`;

export const planWords = {
  bookingsAMonth,
  free: {
    name: "Free",
    tagline: "For people who work alone or are just starting out.",
    action: "Start for free",
    badge: "Start here",
    features: (bookings: string, textPrice: string) => [
      bookingsAMonth(bookings),
      "Unlimited staff",
      "Unlimited services",
      "Connect your own AI app, like ChatGPT or Claude",
      "Add booking to your own website",
      "We don't take a cut of payments (Stripe charges a card fee)",
      `Text reminders for ${textPrice} each, once you add a card`,
    ],
  },
  growing: {
    name: "Growing",
    tagline: "For when you're getting more bookings.",
    action: "Start with Growing",
    intro: "Everything in Free, plus",
    features: (bookings: string) => [bookingsAMonth(bookings), 'No "Powered by bookanything" badge'],
  },
  busy: {
    name: "Busy",
    tagline: "For busy businesses that want help setting up.",
    action: "Start with Busy",
    intro: "Everything in Growing, plus",
    features: (bookings: string) => [
      bookingsAMonth(bookings),
      "We answer your questions first",
      "Our team helps you set up",
      "Try new features early",
    ],
  },
  extraBookings: (price: string) => `${price} for each 100`,
};

export const planCards = {
  switchLabel: "Plan",
  freePer: (bookings: string) => [`for ${bookings} bookings`, "a month"],
  paidPer: ["per business", "per month"],
  extra: (extraBookings: string) =>
    `Growing and Busy never turn a booking away. Bookings over your plan's limit cost ${extraBookings}.`,
  ai: "You can connect your own AI app on every plan at no extra cost. Our built-in assistant costs extra, and you buy credits for it each month.",
};

export const betaOffer = "Start a paid plan during the beta and get 50% off for your first 12 months.";

/** The table that compares the plans. */
export const planTable = {
  switchLabel: "Plan to compare",
  label: "Plan comparison",
  caption: "What is included in each plan",
  feature: "Feature",
  included: "Included",
  notIncluded: "Not included",
  comingSoon: "Coming soon",
  unlimited: "Unlimited",
  extraCost: "Costs extra",
  each: (price: string) => `${price} each`,
  monthly: (price: string) => `${price} a month`,
  bookings: {
    title: "Bookings",
    perMonth: "Bookings a month",
    perMonthHint: (extraBookings: string) => `On Growing and Busy, extra bookings cost ${extraBookings}.`,
    staff: "Staff",
    services: "Services",
    whoDoesWhat: "Choose which staff do which services",
    rooms: "Rooms and equipment",
    noDoubles: "No double bookings",
    groups: "Customer groups, and your own questions when people book",
  },
  page: {
    title: "Your booking page",
    branding: "Your logo and colours",
    noAccount: "Customers can book, change and cancel without an account",
    ownSite: "Add booking to your own website",
    noBadge: 'No "Powered by bookanything" badge',
    ownAddress: "Your own web address",
  },
  payments: {
    title: "Payments",
    cut: "What we take from payments",
    cutHint: "Stripe charges its own card fee.",
    ways: "Customers pay in full, pay a deposit or pay in person",
    refunds: "Automatic refunds that follow your rules",
  },
  messages: {
    title: "Emails and texts",
    emails: "Emails to confirm and remind",
    texts: "Text reminders",
    textsHint: "Add a card to turn them on. You pay monthly, up to a limit that you set.",
  },
  ai: {
    title: "AI",
    connect: "Connect your own AI app",
    customers: "Customers can book with their own AI app",
    setup: "We suggest your setup from a sentence or your website",
    builtIn: "Our built-in assistant",
    builtInHint: "You buy credits for it each month.",
  },
  support: {
    title: "Help",
    email: "Help by email",
    first: "We answer your questions first",
    setup: "Our team helps you set up",
  },
};

// ---------------------------------------------------------------- Pricing page

/** `growing` and `busy` are a plan's name, price and bookings, such as "Growing €19 for 1,000 bookings a month". */
export const pricingMeta = {
  title: "Pricing",
  description: (freeBookings: string, growing: string, busy: string) =>
    `Free for ${freeBookings}. ${growing}, ${busy}. Unlimited staff and services on every plan.`,
  plan: (name: string, price: string, bookings: string) => `${name} ${price} for ${bookings}`,
};

export const pricing = {
  label: "Pricing",
  title: (freeBookings: string) => `Free for ${freeBookings} bookings a month`,
  titleEnd: (nextPrice: string) => `Then from ${nextPrice} a month`,
  body: "Have as many services and staff as you need. We never charge for each member of staff, on any plan. You don't need a card to start.",
  vat: "Prices are in euro and don't include VAT. They may change before our full launch.",
  /** Who the free plan suits. */
  starters: [
    {
      title: "You work on your own",
      body: (freeBookings: string) =>
        `You get your own booking page and as many services as you need. It's free for ${freeBookings} bookings a month. If you take on staff, you don't pay extra for them.`,
    },
    {
      title: "You're starting a business with AI",
      body: () =>
        "Build your website with AI and add our booking to it for free. You can also connect your AI app and ask it to look after your bookings.",
    },
  ],
  promises: {
    staff: { title: "Unlimited staff", body: "Adding a person never costs extra, even on Free." },
    services: {
      title: "Unlimited services",
      body: "Add as many as you like, and choose which staff do them.",
    },
    cut: { title: "We don't take a cut", body: "You keep what customers pay, less Stripe's card fee." },
    cancel: {
      title: "Cancel at any time",
      body: "There's no contract. You can move back to Free when you like.",
    },
  },
  example: {
    label: "An example",
    title: "What a three-person clinic would pay each month",
    body: "Some booking software charges for each person, so you pay more when you hire. Some takes a cut, so you pay more when you're busy. We charge by the number of bookings.",
    heading: (people: number, takings: string) =>
      `A physio clinic with ${people} staff that takes ${takings} in bookings a month`,
    subheading: "What the booking software costs each month.",
    perPerson: "Software that charges for each person",
    perPersonWorking: (people: number, price: string) => `${people} people × ${price}`,
    cut: "A booking site that takes a cut",
    cutWorking: (low: number, high: number, takings: string) => `${low}% to ${high}% of ${takings}`,
    us: (plan: string) => `bookanything ${plan}`,
    usWorking: "This covers everyone. We don't take a cut. Stripe charges a card fee.",
    range: (low: string, high: string) => `${low}–${high}`,
    perMonth: "a month",
    perYear: (price: string) => `${price} a year`,
    note: "These are examples of common ways to charge, not quotes from real companies. Card fees are extra in all three.",
  },
  compare: { label: "Compare plans", title: "What you get with each plan" },
  end: {
    title: "Try it for free",
    body: (freeBookings: string) =>
      `The Free plan covers ${freeBookings} bookings a month, and you don't need a card to sign up.`,
    secondary: "See how it works",
  },
};

export const pricingFaq = {
  label: "FAQ",
  title: "Questions about pricing",
  contact: "Have another question? Email [hello@bookanything.ie](mailto:hello@bookanything.ie).",
  payments: {
    question: "How do payments work?",
    answer: [
      "You connect your own Stripe account, which takes a few minutes. When a customer pays, the money goes straight to that account. For the payment, you are the seller, not us.",
      "We don't take a cut on any plan. Stripe charges its own card fee.",
    ],
  },
  cut: {
    question: "Do you take a cut of my payments?",
    answer: (cardFee: string) => [
      `No. Stripe charges a card fee on each payment, and takes it before the money reaches you. For a standard European card, that is ${cardFee}. Other cards cost more. We don't add anything on top.`,
    ],
    link: "See Stripe's prices",
  },
  refunds: {
    question: "How do refunds work?",
    answer: [
      "You choose how much notice customers must give to cancel. You also choose how much they get back if they cancel late: all of it, part of it or nothing. We then refund them automatically.",
      "If you cancel a booking, the customer gets a full refund unless you choose a smaller one.",
      "Stripe doesn't give back its card fee when you refund a payment.",
    ],
  },
  staff: {
    question: "Does it cost more to add staff?",
    answer: [
      "No. Each plan is one price for your business, with unlimited staff and services. That includes the Free plan.",
    ],
  },
  overLimit: {
    question: "What happens if I go over my plan's bookings?",
    answer: (extraBookings: string) => [
      `On Growing and Busy, customers can keep booking. Bookings over your limit cost ${extraBookings}. We add this to your bill after the month ends. We'll tell you if a bigger plan would cost you less.`,
      "On Free, new online bookings stop until the next month, and customers see a short message. The bookings you already have stay as they are. If you move to a paid plan, customers can book again straight away.",
    ],
  },
  ownSite: {
    question: "Can I use it with a website I built myself?",
    answer: [
      "Yes, on every plan and for free. You add our booking to your website, and customers book without leaving it. It doesn't matter how you built the website.",
    ],
  },
  ai: {
    question: "Is AI included?",
    answer: [
      "You can connect your own AI app on every plan at no extra cost. Our built-in assistant costs extra, and you buy credits for it each month.",
    ],
  },
  data: {
    question: "Where is my data stored? Is it built for GDPR?",
    answer: [
      `${promises.euStorage}. bookanything is Irish-owned and built for GDPR.`,
      "You decide what happens to your customers' data, and we only handle it for you. In GDPR terms, you are the controller and we are the processor.",
      "Answers that you mark as sensitive are seen only by your team. They are never sent to an AI. Read our [privacy policy](/legal/privacy).",
    ],
  },
  cancel: {
    question: "Can I cancel at any time?",
    answer: [
      "Yes. You pay month by month, with no contract. If you cancel, you move to the Free plan and keep your data.",
    ],
  },
  finalPrices: {
    question: "Are these prices final?",
    answer: [
      "These are our launch prices, in euro and without VAT. We may change them before our full launch. If you're already a customer, we'll tell you before any change.",
    ],
  },
};
