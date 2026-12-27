/** Signing in, notifications, Bo the assistant, and the AI apps that people connect. How we write: docs/writing.md. */

/** What the browser tab says on each page. */
export const accountPageTitles = {
  signIn: "Sign in",
  signUp: "Create your account",
  invitation: "Join a team",
  connect: "Connect an app · bookanything",
  connectedApps: "Connected apps",
  approvals: "Approvals",
  approve: "Approve a request",
  notifications: "Notifications",
};

/** Beside the sign-in form. */
export const signInFrame = {
  title: "Let customers book and pay online",
  intro:
    "For physios, car washes, music teachers, clinics and anyone else who works by appointment. Your calendar, customers and payments are in one place.",
  points: [
    {
      title: "Quick to set up",
      body: "Tell us about your business. AI fills in your services, hours and booking page for you to check.",
    },
    {
      title: "No double bookings",
      body: "We keep the person, room and equipment for each booking, so nobody else can book them at that time.",
    },
    {
      title: "We don't take a cut",
      body: "Payments and deposits go to your own Stripe account. Stripe charges a card fee.",
    },
  ],
  agree: "By continuing, you agree to our [terms](/legal/terms) and [privacy policy](/legal/privacy).",
};

/** Signing in and creating an account. */
export const signIn = {
  signUpTitle: "Create your account",
  signInTitle: "Sign in",
  signUpAction: "Create account",
  signInAction: "Sign in",
  continueAs: (name: string) => `Continue as ${name}`,
  other: "Use a different account",
  email: "Email",
  emailPlaceholder: "you@example.com",
  name: "Name",
  namePlaceholder: "Alex Morgan",
  errors: { email: "Enter an email like you@example.com", name: "Enter your name" },
  signingIn: "Signing you in…",
  failed: "We couldn't open your account",
  home: "Go to the home page",
};

/** Only on test copies of the site, never the real one. */
export const testSignIn = {
  badge: "Test sign-in",
  body: "This is a test copy of bookanything. You can sign in as anyone.",
  accounts: "Test accounts",
  orEmail: "or use any email",
  people: {
    owner: { role: "Owner", description: "Runs the test businesses and can change everything." },
    staff: { role: "Staff", description: "A team member who sees their own calendar." },
    customer: { role: "Customer", description: "Books appointments and sees My bookings." },
  },
};

/** Opening an invitation to join a team. */
export const invitation = {
  joining: "Joining the team…",
  joiningBody: "This only takes a moment.",
  working: "Joining",
  joined: (business: string) => `You've joined ${business}`,
  joinedNoName: "You've joined the team",
  opening: "Opening your dashboard…",
  openDashboard: "Open dashboard",
  dashboard: "Go to dashboard",
  bookings: "Go to my bookings",
  otherAccount: "Use a different account",
  failed: "We couldn't add you to the team",
  already: "You're already on the team",
  full: "The team is full",
  notWorking: "This invitation doesn't work anymore",
  notWorkingMember:
    "Someone else used it, or the business took it back. If you still need to join, ask for a new one.",
  notWorkingNew: (email: string) =>
    `Someone else used it, the business took it back, or it wasn't sent to ${email}. Ask the person who invited you for a new one.`,
  yourEmail: "the email that you're signed in with",
};

/** The bell, and the notifications page. */
export const notifications = {
  title: "Notifications",
  short: "Alerts",
  label: (unread: string) => `Notifications, ${unread} unread`,
  shortLabel: (unread: string) => `Alerts ${unread}, unread notifications`,
  loading: "Loading notifications",
  markAllRead: "Mark all as read",
  none: "You've seen everything.",
  all: "All notifications",
  allCount: (count: number) => `All ${count} notifications`,
  emailSettings: "Email settings",
  unread: "(unread)",
  review: "Check",
  more: (count: number) => `${count} more like this`,
  backToday: "Today",
  backBookings: "My bookings",
  emptyTitle: "Nothing yet",
  emptyBody: "We'll tell you here when something needs you.",
  today: "Today",
  yesterday: "Yesterday",
  justNow: "Just now",
  minutesAgo: (n: number) => `${n} min ago`,
  hoursAgo: (n: number) => `${n} h ago`,
  daysAgo: (n: number) => `${n} days ago`,
  email: {
    title: "Email me about",
    help: (email: string) =>
      `We send these to ${email} a minute later, unless you've already opened them here.`,
    yourEmail: "your account email",
    label: "Choose what we email you about",
    on: "We'll email you about these",
    off: "We won't email you about these",
  },
};

/** Bo, the assistant in the dashboard. */
export const assistant = {
  open: (name: string) => `Open ${name}`,
  openWithCount: (name: string, count: number) =>
    `Open ${name}. ${count === 1 ? "1 thing needs" : `${count} things need`} you.`,
  ask: (name: string) => `Ask ${name}`,
  views: (name: string) => `${name} pages`,
  home: "Home",
  memory: "Notes",
  newChat: "New chat",
  notConnected: "AI isn't set up",
  creditsLeft: (credits: string) => `${credits} AI credits left`,
  yourAssistant: "Your assistant",
  outOfCredits: "You've used this month's AI credits",
  off: {
    title: "AI isn't set up yet",
    body: (name: string) => `${name} can't answer questions yet. Everything else here still works.`,
  },
  needYou: (count: number) => (count === 1 ? "1 thing needs you." : `${count} things need you.`),
  nothingNeeded: "Nothing needs you right now.",
  needsYouTitle: "Needs you",
  dismiss: (title: string) => `Dismiss: ${title}`,
  shortcuts: "Things to ask",
  recent: "Recent chats",
  untitledChat: "New chat",
  welcome: "What can I help with?",
  welcomeBody:
    "Ask what's on, find a free time or tell me what to change. I'll always show you a change first.",
  chatLabel: (name: string) => `Chat with ${name}`,
  you: "You said",
  bo: (name: string) => `${name} said`,
  thinking: (name: string) => `${name} is thinking…`,
  failed: "That didn't work",
  seePlans: "See plans",
  unfinished: "Bo stopped before the end of that answer. Try again.",
  messageLabel: (name: string) => `Message ${name}`,
  placeholder: (name: string) => `Ask ${name} anything…`,
  send: "Send",
  done: "What Bo did",
  toolRunning: "(happening now)",
  toolFailed: "(didn't work)",
  toolDone: "(done)",
  moods: {
    idle: "ready",
    listening: "listening",
    thinking: "thinking",
    success: "happy",
    error: "worried",
    attention: "has something to show you",
  },
};

/** Quick things to ask Bo. The questions are sent as the owner's own message. */
export const assistantQuestions = {
  today: "What's on today?",
  todayAsk: (bookings: string) => `What's on today? Tell me about the ${bookings}.`,
  free: "Find a free time",
  freeAsk: "When is the next free time tomorrow?",
  timeOff: "Block time off",
  timeOffAsk: "I need to block some time off. Can you help?",
  lastWeek: "How was last week?",
  lastWeekAsk: (bookings: string) =>
    `How did last week go? Tell me about ${bookings}, cancellations and people who didn't come.`,
  newBooking: (booking: string) => `New ${booking}`,
};

/** Talking instead of typing. */
export const dictation = {
  label: "Speak",
  listening: "Listening…",
  listeningSpoken: "Listening. Speak now.",
  stoppedSpoken: "Stopped listening.",
  hint: "Listening… We don't send anything until you press Send.",
  errors: {
    "not-allowed": "Your browser is blocking the microphone. Allow it in your browser settings.",
    "service-not-allowed": "Speaking to type is turned off on this device. Turn it on in your settings.",
    "no-speech": "We didn't hear anything. Try again.",
    "audio-capture": "We can't find a microphone. Check that it's plugged in and no other app is using it.",
    network: "This needs the internet. Check your connection and try again.",
    "language-not-supported": "You can't speak to type in this language yet.",
    failed: "The microphone stopped. Try again.",
  },
};

/** What Bo remembers about the business. */
export const assistantNotes = {
  intro: (name: string) => `${name} remembers these for everyone on your team.`,
  readOnly: "Owners and admins can change them.",
  empty: "No notes yet.",
  emptyHelp: "Add one below, like where people should park.",
  list: (name: string) => `What ${name} remembers`,
  editLabel: "Edit note",
  save: "Save",
  cancel: "Cancel",
  edit: (note: string) => `Edit: ${note}`,
  remove: (note: string) => `Delete: ${note}`,
  add: "Add a note",
  addPlaceholder: "We close early on Fridays",
  addAction: "Add",
};

/** A change that waits for a yes or a no. */
export const changeCard = {
  status: {
    pending: "Needs your OK",
    confirmed: "Done",
    rejected: "Declined",
    expired: "Ran out of time",
    failed: "Didn't work",
  },
  to: "to",
  affected: "What this changes",
  decline: "Decline",
  /** "until 22:48", or "until tomorrow, 22:48" when that isn't today. */
  until: (time: string, day: string | null) => (day ? `until ${day}, ${time}` : `until ${time}`),
  failed: "We couldn't do this.",
  askBoAgain: "Ask Bo to try again.",
  askAppAgain: (app: string) => `Ask ${app} to try again.`,
  expired: "This ran out of time, so nothing changed.",
  declined: "Declined. Nothing changed.",
  example: {
    title: "Move two bookings to Aoife",
    summary: "Sam is off on Friday afternoon, and Aoife is free at both times.",
    with: "With",
    before: "Sam",
    after: "Aoife",
    items: [
      { title: "15:30 · Rory", detail: "Follow-up" },
      { title: "16:15 · Jo", detail: "First visit" },
    ],
    action: "Move both",
  },
};

/** Changes that AI apps asked for, for a business and for a customer. */
export const approvals = {
  title: "Approvals",
  from: (app: string, when: string) => `From ${app} · ${when}`,
  disconnected: (app: string) => `${app} isn't connected anymore, so this can't go ahead.`,
  goBack: (app: string) => `You can go back to ${app}. It can see that this is done.`,
  yourApp: "Your AI app",
  waiting: "Waiting for you",
  thisWeek: "This week",
  emptyTitle: "Nothing to approve",
  business: {
    intro: "What your AI apps asked to change here, and what happened.",
    one: "Approve a change",
    wants: (app: string, business: string) => `${app} wants to make this change at ${business}.`,
    wantsFirst: (app: string, business: string) =>
      `${app} wants to make this change at ${business}. Nothing happens until you approve it.`,
    alsoInApp: (app: string) =>
      `Your business lets AI apps make this kind of change. It can also go ahead when you say yes in ${app}.`,
    empty:
      "When an AI app like Claude or ChatGPT wants to change something, you'll see it here. Nothing happens until you approve it.",
    connect: "Connect your AI app",
  },
  customer: {
    intro: "What your AI apps asked to book, move or cancel for you, and what happened.",
    one: "Approve a request",
    wants: (app: string, business: string | null) =>
      `${app} wants to do this${business ? ` with ${business}` : ""}.`,
    wantsFirst: (app: string, business: string | null) =>
      `${app} wants to do this${business ? ` with ${business}` : ""}. Nothing happens until you approve it.`,
    alsoInApp: (app: string) =>
      `You let your AI apps make this kind of change. It can also go ahead when you say yes in ${app}.`,
    empty: "When your AI app needs your OK, you'll see it here. Nothing happens until you say yes.",
    connect: "How to connect an AI app",
  },
};

/** The apps that someone has connected to their account. */
export const connectedApps = {
  title: "Connected apps",
  intro:
    "The AI apps that can use your bookanything account. When you disconnect one, it loses access straight away.",
  loading: "Loading your connected apps",
  emptyTitle: "No connected apps",
  empty: "Connect an AI app like Claude or ChatGPT, and you'll see here what it can do.",
  how: "How to connect an AI app",
  another: "Want to add another one?",
  example: {
    name: "Your AI app",
    host: "your AI app",
    see: "See your bookings",
    book: "Book and move them, with your OK",
  },
  forBusinesses: "Your businesses",
  forBookings: "Your bookings",
  returnsTo: (host: string) => `Sends you back to ${host}`,
  can: "What it can do",
  disconnect: "Disconnect",
  disconnectApp: (app: string) => `Disconnect ${app}`,
  disconnectTitle: (app: string) => `Disconnect ${app}?`,
  disconnectBusiness: (app: string) =>
    `${app} loses access to your businesses straight away. Everything that it already changed stays the same. You can connect it again from the app at any time.`,
  disconnectCustomer: (app: string) =>
    `${app} loses access to your bookanything account straight away. Your bookings stay the same. You can connect it again from the app at any time.`,
  disconnected: (app: string) => `${app} is disconnected`,
  disconnectFailed: (app: string) => `We couldn't disconnect ${app}. Try again.`,
  addressCopied: "Address copied",
  copyFailed: "We couldn't copy the address. Select it and copy it yourself.",
  copy: (what: string) => `Copy ${what}`,
};

/** Which changes a customer's AI app can make without asking on bookanything first. */
export const appChanges = {
  title: "What your AI apps can do",
  intro: (approvalsPath: string) =>
    `When an AI app wants to book, move or cancel something, you approve it on bookanything first. The app gives you a link, and you can also find it under [Approvals](${approvalsPath}). Tick the changes that can go ahead when you say yes in the app instead.`,
  label: "Changes that you don't need to approve here",
  bookings: "Booking and moving",
  bookingsHelp: "Making new bookings and moving them to another time.",
  cancellations: "Cancelling",
  cancellationsHelp: "Cancelling a booking. You get the refund that the business's rules allow.",
  saved: "Saved",
};

/**
 * The page where someone lets an AI app use their account. Every sentence here is a promise about what the app can do
 * and what needs a yes, so check the code before changing one.
 */
export const consent = {
  wantsBusiness: "wants to help run your business on bookanything",
  wantsAccount: "wants to use your bookanything account",
  before: "You've connected this app before",
  lets: (app: string) => `If you allow it, ${app} can:`,
  stop: "You can disconnect this app at any time.",
  connectedApps: "See your connected apps",
  cancel: "Cancel",
  allow: "Allow",
  failed: "We couldn't finish connecting. Try again.",
  noBusiness: "You don't have a business on bookanything yet",
  noBusinessBody:
    "The app can create a business for you. You'll be its owner. The app can then help you to set it up and run it.",
  businesses: "It can do what you can do at these businesses, and at any that you join or create later:",
  notAllowed: "Not allowed yet",
  notAllowedHelp:
    'Where it says "Not allowed yet", the app can\'t use that business. The owner must first let you use AI apps, in Settings, under AI apps.',
  changes: [
    "The app can look things up straight away.",
    "It can't make changes by itself. You approve each one on bookanything first, like a booking, a cancellation or time off.",
    "The owner can let some kinds of change go ahead when you say yes in the app instead.",
    "Until a business takes its first booking, changes to its setup also go ahead when you say yes in the app. Its setup is its details, services, staff, hours and rules.",
    "Only allow apps that you trust.",
  ],
  roles: { owner: "Owner", admin: "Admin", staff: "Staff" },
  sentBack: "After this, you'll go back to",
  onDevice:
    "**This app runs on your device.** Only carry on if you just started this from an app on this device.",
  signedInAs: "Signed in as",
  yourAccount: "your account",
  switchAccount: "Switch account",
  loading: "Loading",
  loadFailed: "We couldn't load this page",
  badLink: "This link doesn't work",
  badLinkMissing: "Part of the link is missing.",
  badLinkHelp: "We didn't share anything. To try again, go back to the app that you came from.",
  bookings: "Go to my bookings",
  returning: "Taking you back to the app…",
};

/** When an app was connected and last used. */
export const appDates = {
  connected: (date: string) => `Connected ${date}`,
  never: "Not used yet",
  today: "Last used today",
  yesterday: "Last used yesterday",
  daysAgo: (days: number) => `Last used ${days} days ago`,
  on: (date: string) => `Last used on ${date}`,
};

/** The frame around help pages. */
export const helpFrame = { label: "Help", contents: "On this page" };
