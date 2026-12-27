/**
 * Words a customer sees when they book, change or cancel, and on a business's own website.
 * How we write: docs/writing.md.
 */

/** Prices in lists of services. */
export const prices = {
  free: "Free",
  from: "from",
  fromCapital: "From",
};

/** The booking page, around the steps. */
export const bookingPage = {
  pageTitle: (business: string) => `Book with ${business}`,
  pageTitleUnknown: "Book online",
  loading: "Loading",
  myBookings: "My bookings",
  signIn: "Sign in",
  servicesFailed: "We couldn't load the services",
  siteFailed: "We couldn't load this page",
  notFound: {
    title: "This booking page doesn't exist",
    body: (address: string) =>
      `There's no business at bookanything.ie/${address}. Check the link you were given.`,
    action: "Go to bookanything",
  },
};

/** The steps: progress, headings and buttons. */
export const bookingSteps = {
  progress: "Booking progress",
  step: (n: number) => `Step ${n}`,
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  /** One word each, so that they fit on a phone. */
  names: {
    group: "You",
    service: "Service",
    extras: "Extras",
    resource: "Who",
    time: "Time",
    details: "Details",
    review: "Confirm",
  },
  back: "Back",
  continue: "Continue",
  review: "Review",
  /** Shown while we send the customer to pay. */
  goingToPay: {
    label: "Opening the payment page",
    title: "Taking you to the payment page…",
    body: "We're keeping this time for you while you pay.",
  },
};

export const groupStep = {
  title: "Which best describes you?",
  body: "We'll show you what you can book.",
  label: "Who is booking",
};

export const serviceStep = {
  title: "Choose a service",
  empty: {
    title: "You can't book online here yet",
    body: "This business hasn't added any services to book online. Contact them directly.",
  },
  otherServices: "Other",
  options: (count: number) => `${count} options`,
  groupSize: (people: number) => `Up to ${people} people`,
  online: "Online",
  atYourAddress: "At your address",
  requestToBook: "Request to book",
  payInPerson: "Pay in person",
  deposit: (amount: string) => `${amount} deposit`,
  depositOrInPerson: (amount: string) => `${amount} deposit or pay in person`,
  onlineOrInPerson: "Pay online or in person",
  /** Under the list, for every service. */
  emailed: "We'll email you the details.",
  canCancel: "You can cancel online.",
  detailsShared: (business: string) => `We only share your details with ${business}.`,
  payOnline: "You can pay safely online.",
};

export const extrasStep = {
  optionAndExtras: "Choose an option and any extras.",
  option: "Choose the option that suits you.",
  extras: "Add any extras you'd like.",
  optionTitle: "Choose an option",
  optionLabel: "Option",
  extrasTitle: "Add extras",
  extrasBody: "Optional. Pick as many as you like.",
  extrasLabel: "Extras",
};

/** Who or what to book. `who` is the business's own word, such as "therapist" or "room". */
export const resourceStep = {
  title: (who: string) => `Choose your ${who}`,
  anyForSoonest: 'Choose "Any" for the earliest free time.',
  anyForAll: 'Choose "Any" to see every free time.',
  any: (who: string) => `Any ${who}`,
  anyBody: "This shows the most free times. We'll pick one that's free for you.",
};

export const timeStep = {
  title: "Pick a time",
  justTaken: "Someone just booked that time. Pick another one.",
  justTakenNext: "Someone just booked that time. Here's the next one that's free.",
  timeZone: (cityTime: string) => `Times are in ${cityTime}.`,
  timeZoneDiffers: "Your device is set to a different time zone.",

  // The calendar
  chooseDate: "Choose a date",
  week: "Week",
  month: "Month",
  previousWeek: "Previous week",
  nextWeek: "Next week",

  // The times on a day
  times: "Free times",
  loadingTimes: "Loading free times",
  timesFailed: "We couldn't load the free times",
  updating: "Updating…",
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  deals: "Highlighted times cost less",
  placesLeft: (count: number) => (count === 1 ? "1 place left" : `${count} places left`),

  // No times
  noneOnDay: "No free times on this day",
  noneOnDayTryNext: "Pick another day, or go to the next one with free times.",
  noneOnDayTryAnother: "Try another date.",
  nextFree: (day: string) => `Next free day: ${day}`,
  checkMonth: (month: string) => `Check ${month}`,
  noneAtAll: {
    title: "No free times right now",
    body: "There are no times to book online in the next few weeks. Check back soon, or contact the business.",
  },
};

/** A day that customers can't book yet. */
export const dayNotOpenYet = {
  opens: (when: string) => `Booking opens ${when}`,
  opensBody: (day: string) => `You can't book ${day} yet. Come back when booking opens.`,
  closed: "You can't book this day yet",
  closedBody: (day: string) =>
    `The business hasn't opened booking for ${day}. Check back later, or contact them.`,
  opensIn: (time: string) => `Opens in ${time}`,
  underAMinute: "under a minute",
  openingNow: "Opening now…",
};

/** For a business that shows one free time after another, with no calendar. */
export const nextTime = {
  next: "Next free time",
  nextAfter: "Next free time after that",
  chosen: "Your chosen time",
  book: "Book this time",
  continue: "Continue with this time",
  choose: "Choose this time",
  later: "Show a later time",
  earliest: "Back to the earliest time",
  loading: "Finding the next free time",
  failed: "We couldn't find the next free time",
  noLater: "No later times",
  noLaterBody: "That was the last time you can book online for now.",
  moreOpen: (when: string) => `You can book more times ${when}`,
  moreOpenLine: (when: string) => `You can book more times ${when}.`,
  moreOpenBody: "There are no free times right now. Come back then to book.",
};

export const detailsStep = {
  title: "Your details",
  signIn: (href: string) => `Have an account? [Sign in](${href}) to keep all your bookings in one place.`,
  name: "Full name",
  email: "Email",
  emailHelp: "We'll email you the details and a link to see them again.",
  phone: "Phone",
  phoneExample: "+353 87 123 4567",
  phoneNeeded: (business: string) => `${business} may call if something changes.`,
  phoneOptional: "For reminders, or if something changes.",
  notes: "Anything we should know?",
  notesExample: "Allergies, access needs…",
  private: "Private",
  privateHelp: "Only you and the business can see your answer",
  onlySharedWith: (business: string) => `We only share this with ${business}.`,
  errors: {
    name: "Enter your name",
    nameTooLong: "Your name must be 120 letters or fewer",
    email: "Enter your email",
    emailWrong: "Enter a full email address, like name@example.com",
    phone: "Enter your phone number",
    phoneWrong: "Enter a full phone number, like +353 87 123 4567",
    notesTooLong: "Your note must be 2,000 letters or fewer",
    tick: "Tick this box to continue",
    choose: "Choose an option",
    answer: "Answer this question",
    answerTooLong: (limit: string) => `Your answer must be ${limit} letters or fewer`,
    notAnOption: "Choose one of the options",
    number: "Enter a number",
  },
};

export const reviewStep = {
  title: "Check and confirm",
  titleRequest: "Check your request",
  when: "When",
  what: "What",
  details: "Your details",
  payment: "Payment",
  change: "Change",
  changeLabel: (section: string) => `Change ${section}`,
  withPerson: (name: string) => `With ${name}`,
  notes: "Notes",
  yes: "Yes",
  howToPay: "How to pay",
  payOnline: "Pay online now",
  payOnlineBody: "Card, Apple Pay or Google Pay.",
  payInPerson: "Pay in person",
  payInPersonBody: "Nothing to pay now.",
  request: (business: string) => `${business} checks each request. We'll email you when they reply.`,
  shared: (business: string, booking: string) =>
    `We share your details with ${business} so they can look after your ${booking}.`,
  privacy: "Read our [privacy notice](/legal/privacy).",
  continueToPayment: (amount: string) => `Continue to payment · ${amount}`,
  sendRequest: "Send request",
  confirm: (booking: string) => `Confirm ${booking}`,
  confirmInPerson: (booking: string, amount: string) => `Confirm ${booking} · ${amount} in person`,
};

/** The booking so far, beside the steps, and its prices. */
export const bookingSummary = {
  title: (booking: string) => `Your ${booking}`,
  start: "Choose a service to start",
  chooseOption: "Choose an option",
  chooseTime: "Choose a time",
  change: "Change",
  show: (booking: string) => `Show your ${booking}`,
  total: "Total",
  dueNow: "Pay now",
  depositNow: "Deposit to pay now",
  later: "Pay at your appointment",
  paidInFull: "You pay online when you book.",
  deposit: (now: string, later: string) => `Pay a ${now} deposit now and ${later} at your appointment.`,
  inPerson: "Nothing to pay now. Pay at your appointment.",
};

/** The business's rules for cancelling, before the customer books. */
export const cancellationRules = {
  notOnline: (business: string) => `You can't cancel online. Contact ${business} if your plans change.`,
  anyTime: "any time before your appointment",
  upTo: (notice: string) => `up to ${notice} before`,
  days: (count: number) => `${count} days`,
  hours: (count: number) => (count === 1 ? "1 hour" : `${count} hours`),
  /** Nothing is paid online. */
  free: (when: string) => `Free cancellation ${when}.`,
  /** Paid online, in full or as a deposit. */
  fullRefund: (when: string) => `Cancel ${when} for a full refund.`,
  laterFull: "If you cancel later, you still get a full refund.",
  laterNone: "If you cancel later, you won't get a refund.",
  laterPart: (percent: number) => `If you cancel later, you get back ${percent}% of what you paid.`,
};

/** When a booking can't be made. */
export const bookingErrors = {
  checkChoices: "Check what you chose",
  full: {
    title: (business: string, bookings: string) => `${business} can't take more online ${bookings} right now`,
    body: "Contact them directly.",
    bodyContact: (contact: string) => `Contact them directly: ${contact}.`,
  },
  tooMany: { title: "You've tried too many times", body: "Wait a minute, then try again." },
  priceChanged: { title: "The price has changed", nothingBooked: "Nothing has been booked yet." },
  noPayments: {
    title: "You can't pay online right now",
    body: (business: string) => `${business} can't take online payments at the moment.`,
    payInPerson: 'Choose "Pay in person" to book now and pay at your appointment.',
    contact: "Contact them directly.",
    contactWith: (contact: string) => `Contact them: ${contact}.`,
  },
  offline: {
    title: "We couldn't connect",
    body: "Check your internet and try again. You won't be booked twice.",
  },
  other: "We couldn't make your booking",
};

/** One booking's own page, opened from the email or right after booking. */
export const manageBooking = {
  pageTitle: "Your booking",
  title: (booking: string) => `Your ${booking}`,
  loading: "Loading",
  bookAgain: "Book again",
  notFound: {
    title: "This link doesn't work",
    body: "Part of the link may be missing. Open it again from your latest email, or contact the business.",
    signIn: "Sign in to see your bookings",
    home: "Go to the home page",
  },

  // What happened, at the top of the page
  booked: "You're booked",
  bookedAndPaid: "You're booked and paid",
  bookedBody: (email: string) => `We've emailed the details to ${email}.`,
  seeYou: (when: string) => `See you ${when}.`,
  laterToday: (time: string) => `later today at ${time}`,
  tomorrow: (time: string) => `tomorrow at ${time}`,
  onDate: (date: string) => `on ${date}`,
  requested: "Request sent",
  requestedAndPaid: "Payment received and request sent",
  requestedBody: (business: string, email: string) =>
    `${business} checks each request. We'll email ${email} when they reply. We're keeping this time for you until then.`,
  /** Used in place of an email address when we don't have one. */
  you: "you",
  checkingPayment: "Checking your payment…",
  checkingPaymentBody: "This usually takes a few seconds. You can stay on this page.",
  stillChecking: "We're still checking your payment",
  stillCheckingBody: (email: string) =>
    `This is taking longer than usual. You don't need to pay again. We'll email ${email} when it's confirmed.`,
  payToFinish: "Pay to finish booking",
  notPaid: "You haven't paid yet",
  payToFinishBody: (booking: string) => `Pay to confirm your ${booking}.`,
  keepingTime: "We're keeping this time for you.",
  timeLeft: "Time left:",
  pay: (amount: string) => `Pay ${amount}`,
  timeToPayOver: "Your time to pay has run out",
  notPaidInTime: "This wasn't paid for in time",
  notPaidInTimeBody:
    "We didn't get your payment in time, so your booking has ended. If you paid late, we'll refund you.",
  cancelled: "Cancelled",
  cancelledBody: (booking: string) => `This ${booking} won't go ahead.`,
  refunded: (amount: string) =>
    `${amount} is on its way back to your card. It usually takes 5 to 10 working days.`,
  bookAnother: "Book another time",
  past: "This has passed",
  pastBody: (business: string) => `Thanks for booking with ${business}.`,

  // The booking
  when: "When",
  with: "With",
  price: "Price",
  where: "Where",
  reference: "Reference",
  depositPaid: (amount: string) => `${amount} deposit paid`,
  paid: (amount: string) => `${amount} paid`,
  leftToPay: (amount: string) => `${amount} to pay at your appointment`,
  refundedAmount: (amount: string) => `${amount} refunded`,
  changeTime: "Change the time",
  cancel: (booking: string) => `Cancel ${booking}`,
  contact: (business: string) => `Need to change something? Contact ${business}.`,
  contactPhone: (business: string, phone: string) =>
    `Need to change something? Contact ${business} on ${phone}.`,
  cancelledToast: (booking: string) => `Your ${booking} was cancelled`,

  // Under the booking
  saveLink: {
    title: "Keep the link to this page",
    body: (booking: string) =>
      `Use it to see or change your ${booking} later. It's also in your confirmation email.`,
    copy: "Copy link",
    copied: "Copied",
    failed: "We couldn't copy the link. Copy it from the top of your browser instead.",
  },
  createAccount: {
    title: (bookings: string) => `Keep all your ${bookings} in one place`,
    body: (email: string) => `Create a free account with ${email} to see and manage everything you book.`,
    yourEmail: "your email",
    action: "Create account",
  },
};

export const depositBadge = {
  label: "Deposit paid",
  help: "You've paid the deposit. Pay the rest at your appointment.",
};

export const addToCalendar = {
  button: "Add to calendar",
  google: "Google Calendar",
  others: "Apple, Outlook and others",
  /** The notes inside the calendar entry. */
  reference: (reference: string) => `Reference ${reference}`,
  with: (people: string) => `With ${people}`,
  manage: (link: string) => `See your booking: ${link}`,
};

/** Moving a booking to another time. */
export const changeTime = {
  title: "Choose a new time",
  dialogTitle: (service: string) => `Change the time of ${service}`,
  dialogBody: (business: string, date: string, time: string) =>
    `Your current time with ${business} is ${date} at ${time}.`,
  current: (date: string, time: string) => `Your current time is ${date} at ${time}.`,
  back: (booking: string) => `Back to your ${booking}`,
  keep: "Keep current time",
  moveTo: (date: string, time: string) => `Move to ${date}, ${time}`,
  chooseNew: "Choose a new time",
  moved: (date: string, time: string) => `Moved to ${date}, ${time}`,
  justTaken: "Someone just booked that time. Pick another one.",
};

/** Asking whether to cancel, with what the customer gets back. */
export const cancelBooking = {
  booking: "booking",
  title: (booking: string) => `Cancel your ${booking}?`,
  body: (service: string, when: string, business: string) =>
    `${service} on ${when} with ${business}. You can't undo this.`,
  confirm: (booking: string) => `Cancel ${booking}`,
  keep: (booking: string) => `Keep ${booking}`,
  reason: "Reason",
  reasonHelp: (business: string) => `We'll share this with ${business}.`,
  reasonExample: "Something came up…",

  notPaidYet: "You haven't paid online yet, so there's nothing to refund.",
  nothingOnline: "There's no online payment to refund.",
  fullRefund: (amount: string) => `You'll get a full refund of ${amount}.`,
  partRefund: (amount: string, rest: string) =>
    `You'll get ${amount} back. You won't get back the other ${rest}.`,
  noRefund: (amount: string) => `You won't get back the ${amount} you paid online.`,
  /** Part of the payment was refunded before. */
  noFurtherRefund: (amount: string) => `You won't get back the ${amount} that's left of your online payment.`,
  paidInPerson: (amount: string) =>
    `We can't refund the ${amount} you paid in person. Ask the business about it.`,
};

/** Every booking a signed-in customer has. */
export const myBookings = {
  title: "My bookings",
  connectedApps: "Connected apps",
  tabs: "Bookings",
  upcoming: "Upcoming",
  past: "Past and cancelled",
  loading: "Loading bookings",
  noneUpcoming: {
    title: "Nothing coming up",
    body: "When you book with a business on bookanything, you'll see it here.",
    bookAgain: "Book again with",
    explore: "Find somewhere to book",
  },
  nonePast: "No past bookings yet",
  nextLabel: "Your next booking",
  next: (day: string) => `Next · ${day}`,
  laterThatDay: (day: string) => `Later · ${day}`,
  showMore: (left: number) => `Show more (${left} left)`,
  bookAgain: "Book again",
  manage: "Manage",
  timeToPay: "Time left to pay:",
  payNow: "Pay now",
  payNowAmount: (amount: string) => `Pay now · ${amount}`,
  leftToPay: (amount: string) => `${amount} to pay at your appointment`,
  cantChange: (business: string) => `You can't change this online. Contact ${business} if your plans change.`,
  changeTime: "Change the time",
  cancel: "Cancel",
  cancelled: (service: string, business: string) => `${service} with ${business} was cancelled`,
  invitation: {
    title: (business: string) => `${business} invited you to join their team`,
    body: (role: string) =>
      `Their plan has no room for another person yet. When it does, we'll add you as ${role}.`,
    admin: "an admin",
    staff: "a member of staff",
  },
};

/** The short link in a reminder text. */
export const shortLink = {
  pageTitle: "Your booking",
  opening: "Opening your booking",
  title: "This link doesn't work",
  body: "We couldn't find a booking for it. Use the link in your confirmation email instead.",
  home: "Go to the home page",
};

/** The payment page used only when testing the site. */
export const testPayment = {
  banner: "This is a test payment. You won't be charged.",
  notFound: "We can't find this payment",
  notFoundBody: "This test payment doesn't exist, or test payments are turned off.",
  loading: "Loading",
  testMode: "Test",
  payBusiness: (business: string) => `Pay ${business}`,
  reference: (reference: string) => `Reference ${reference}`,
  keepingTime: "We're keeping this time for you. Time left:",
  done: "You've already paid",
  doneBody: "There's nothing more to do. Check your email for the details.",
  ranOut: "Your time to pay has run out",
  closed: "You can't pay here any more",
  startAgain: "Start again from the business's booking page.",
  back: (business: string) => `Back to ${business}`,
  title: "Pay by card",
  email: "Email",
  card: "Card details",
  cardHelp: "This is a test card. You don't need to fill anything in.",
  pay: (amount: string) => `Pay ${amount}`,
  cancel: "Cancel and go back",
  about: (business: string) => `Real customers pay on Stripe's page, and the money goes to ${business}.`,
};

/** A business's own website, built with bookanything. */
export const businessSite = {
  nav: "Site",
  menu: "Menu",
  closeMenu: "Close menu",
  bookNow: "Book now",
  bookOnline: "Book online",
  book: "Book",
  bookService: (service: string) => `Book ${service}`,
  viewServices: "See services",
  openDays: (days: number) => (days === 1 ? "Open 1 day a week" : `Open ${days} days a week`),
  bookAnyTime: "Book online any time",
  directions: "Get directions",
  today: "Today",
  closed: "Closed",
  call: "Call",
  email: "Email",
  visit: "Visit",
  myBookings: "See my bookings",
  madeWith: "Made with bookanything",
  photoBy: "Photo by",
  photoOn: "on",
};

/** What the owner sees in the preview, where a part of the website is still empty. */
export const siteHints = {
  services: {
    title: "No services to show",
    body: "Add services that customers can book, or pick some for this section.",
  },
  team: { title: "No team members yet", body: "Add your staff and they'll appear here." },
  about: { title: "Tell your story", body: "Write a few lines about your business." },
  gallery: {
    title: "No photos yet",
    body: "Upload photos of your place and your work, or pick from our free photos.",
  },
  testimonials: {
    title: "No reviews yet",
    body: "Add quotes from real customers, with their permission. Visitors won't see this section until you do.",
  },
  faq: { title: "No questions yet", body: "Add the questions that customers ask you most." },
  contact: {
    title: "No contact details",
    body: "Add a phone number, email or address in Settings, under General.",
  },
};

/** Choosing how the booking page or website looks. */
export const stylePicker = {
  bookingPage: "Booking page style",
  website: "Website style",
  exampleTime: "Today · 10:30",
  exampleBook: "Book",
  patterns: {
    aurora: "Soft glow",
    mesh: "Blended colours",
    waves: "Waves",
    grid: "Grid",
    dots: "Dots",
    rays: "Rays",
  },
};
