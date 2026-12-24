/** The editor for a business's own website. How we write: docs/writing.md. */

/** The top of the editor. */
export const websiteEditor = {
  title: "Website",
  loading: "Loading your website",
  views: "Edit or preview",
  edit: "Edit",
  preview: "Preview",
  tabsLabel: "Website editor",
  tabs: { design: "Design", sections: "Sections", ai: "AI", history: "History" },
  aiWorking: "AI is changing your website. You can edit again when it's done.",
  lastPublished: (when: string) => `Last published ${when}`,
  unsaved: "Not saved yet",
  notPublished: "Saved, not published",
  published: "Published",
  toFix: (count: number) => `${count} to fix`,
  viewSite: "View website",
  previewDraft: "Preview your changes",
  discard: "Undo changes",
  save: "Save",
  publish: "Publish",
  saved: "Saved",
  nowOnline: "Your website is online",
  view: "View",
  changedElsewhere:
    "Someone else changed the website. Save again to keep your changes, or undo them to see the latest version.",
  off: {
    title: "Set up your booking page under Branding",
    body: "You can change its colour, logo and style there.",
    action: "Open Branding",
  },
  noAccess: {
    title: "Only owners and admins can edit the website",
    body: "Ask an owner or admin of this business to change it.",
    action: "Back to Today",
  },
};

/** The picture of the website beside the editor. */
export const websitePreview = {
  label: "Website preview",
  size: "Preview size",
  computer: "Computer",
  phone: "Phone",
  colours: "Preview colours",
  light: "Light",
  dark: "Dark",
};

/** The Design tab. */
export const designTab = {
  style: "Style",
  styleHelp: "This changes the fonts, shapes, spacing and background. Your words and photos stay the same.",
  colours: "Colours",
  coloursHelp:
    "We use your main colour for buttons and links. We adjust it a little so that words are easy to read.",
  mainColour: "Main colour",
  secondColour: "Use a second colour",
  secondFromStyle: (style: string) => `When this is off, ${style} picks a colour to match.`,
  secondOff: "When this is off, we use your main colour.",
  secondPicker: "Second colour",
  search: "Google and sharing",
  searchHelp: "What people see on Google and when someone shares your link.",
  pageTitle: "Page title",
  description: "Description",
  descriptionPlaceholder: (business: string) => `Book online with ${business}.`,
};

/** The styles to pick from. */
export const websiteStyles = {
  calm: {
    name: "Calm",
    description: "Warm sand colours, soft headings and plenty of space.",
    bestFor: "Physio, wellness, massage, yoga",
  },
  bold: {
    name: "Bold",
    description: "Big, heavy letters and strong colours.",
    bestFor: "Car washes, garages, gyms",
  },
  minimal: {
    name: "Minimal",
    description: "Simple and tidy, with lots of white space.",
    bestFor: "Consultants, coaches, any business",
  },
  editorial: {
    name: "Editorial",
    description: "Looks like a magazine, with elegant headings and thin lines.",
    bestFor: "Salons, studios, boutiques",
  },
  playful: {
    name: "Playful",
    description: "Round, colourful and friendly.",
    bestFor: "Music lessons, kids' classes, tutors",
  },
  clinical: {
    name: "Clinical",
    description: "Clean and cool, with the facts first.",
    bestFor: "GP practices, dental, clinics",
  },
};

/** The Sections tab. */
export const sectionsTab = {
  title: "Sections",
  help: "They show on your website in this order. A hidden section keeps its words and photos.",
  count: (used: number, max: number) => `${used} of ${max} sections`,
  add: "Add",
  addTitle: "Add a section",
  hidden: "Hidden",
  toFix: (count: number) => `${count} to fix`,
  drag: (section: string) => `Drag to move ${section}`,
  hide: (section: string) => `Hide ${section}`,
  show: (section: string) => `Show ${section}`,
  options: (section: string) => `${section} options`,
  moveUp: "Move up",
  moveDown: "Move down",
  duplicate: "Make a copy",
  remove: "Remove section",
  removeTitle: (section: string) => `Remove the ${section} section?`,
  removeBody:
    "This takes its words and photos off your website. You can get them back from History until you publish.",
  removeConfirm: "Remove section",
  tooMany: (max: number) => `Your website can have up to ${max} sections.`,
  onlyOne: (section: string) => `You can only have one ${section} section.`,
  allServices: "All services",
  everyone: "Everyone",
  services: (count: number) => `${count} ${count === 1 ? "service" : "services"}`,
  people: (count: number) => `${count} ${count === 1 ? "person" : "people"}`,
  photos: (count: number) => (count === 0 ? "No photos yet" : `${count} ${count === 1 ? "photo" : "photos"}`),
  reviews: (count: number) =>
    count === 0 ? "No reviews yet" : `${count} ${count === 1 ? "review" : "reviews"}`,
  questions: (count: number) =>
    count === 0 ? "No questions yet" : `${count} ${count === 1 ? "question" : "questions"}`,
};

/** The kinds of section. */
export const sectionKinds = {
  hero: { name: "Top of page", description: "Your name, a short intro and the main booking button." },
  services: { name: "Services", description: "What people can book, with prices and times." },
  team: { name: "Team", description: "The people that customers can book, with a few words about each." },
  about: { name: "About", description: "Your story." },
  gallery: { name: "Photos", description: "Photos of your place and your work." },
  testimonials: {
    name: "Reviews",
    description: "What your customers say. This stays hidden until you add one.",
  },
  faq: { name: "Questions", description: "Answers to things that customers often ask." },
  hours: { name: "Hours and location", description: "Your opening hours and address, from your settings." },
  cta: { name: "Booking reminder", description: "A big button that asks people to book." },
  contact: { name: "Contact", description: "Your phone, email and address." },
};

/** The links to each section at the top of a business's website. */
export const sectionLinks = {
  services: "Services",
  team: "Team",
  about: "About",
  gallery: "Photos",
  testimonials: "Reviews",
  faq: "Questions",
  hours: "Visit",
  contact: "Contact",
};

/** The boxes to fill in for each section. */
export const sectionForms = {
  heading: "Heading",
  intro: "Intro",
  text: "Text",
  image: "Photo",
  hero: {
    layout: "Layout",
    layoutHelp:
      "Side by side puts the photo next to the words. Behind puts it behind the words. Words only has no photo.",
    layoutLabel: "Layout of the top of the page",
    layouts: { split: "Side by side", cover: "Behind", minimal: "Words only" },
    above: "Small text above the heading",
    abovePlaceholder: "Dublin 2 · Book online",
    button: "Booking button",
    buttonPlaceholder: "Book now",
    imageHelp: "This shows next to your heading, or behind it.",
  },
  about: {
    textHelp: "Leave an empty line to start a new paragraph.",
    highlights: "Good to know",
    highlightsHelp: (max: number) =>
      `Write one on each line, up to ${max}. Only add things that are true, like "Evening appointments".`,
  },
  bookingButton: "Button",
  services: {
    showPrices: "Show prices",
    showTimes: "Show how long each takes",
    title: "Services to show",
    all: "Show every service that customers can book",
    allHelp: "We add new services for you.",
    none: "Customers can't book any services yet.",
  },
  gallery: { photos: "Photos", add: "Add photo", remove: (n: number) => `Remove photo ${n}` },
  questions: { title: "Questions", item: "question", question: "Question", answer: "Answer" },
  reviews: {
    warning: "Only add real words from real customers, with their permission. AI never writes reviews.",
    title: "Reviews",
    item: "review",
    empty: "This section stays hidden on your website until you add a review.",
    quote: "What they said",
    name: "Name",
    detail: "About them",
    detailPlaceholder: "Customer since 2024",
  },
  team: {
    empty: (href: string) => `[Add your staff](${href}) and they show here.`,
    removed: "Someone you removed",
    title: "People",
    all: "Show everyone",
    allHelp: "We use the description that you wrote for each person.",
    bio: "About them",
    photo: "Photo",
  },
  hours: {
    source: (hours: string, settings: string) =>
      `This shows the [opening hours](${hours}) and [address](${settings}) that you've set. Change them there.`,
    note: "Note",
    notePlaceholder: "Free parking behind the building",
    showAddress: "Show address",
    showMap: "Show a link for directions",
  },
  contact: {
    source: (settings: string) =>
      `This shows the phone, email and address from your [settings](${settings}). Change them there.`,
    showPhone: "Show phone",
    showEmail: "Show email",
    showAddress: "Show address",
  },
  list: {
    add: (item: string) => `Add ${item}`,
    moveUp: (item: string, n: number) => `Move ${item} ${n} up`,
    moveDown: (item: string, n: number) => `Move ${item} ${n} down`,
    remove: (item: string, n: number) => `Remove ${item} ${n}`,
  },
};

/** Choosing a photo. */
export const photoPicker = {
  title: "Choose a photo",
  intro: "Add your own photo, pick a free one, or use a background in your colours.",
  tabs: { upload: "Your photo", stock: "Free photos", generated: "Backgrounds" },
  uploadOff: {
    title: "You can't add your own photos yet",
    body: "This isn't set up on this website. Use a free photo or a background.",
  },
  stockOff: {
    title: "Free photos aren't available yet",
    body: "This isn't set up on this website. Add your own photo or use a background.",
  },
  search: "Search for free photos",
  searchPlaceholder: "Search, like calm treatment room",
  typeMore: "Type at least two letters to search.",
  none: "We didn't find any photos. Try other words.",
  use: (photographer: string, description: string) =>
    `Use photo by ${photographer}${description ? `: ${description}` : ""}`,
  credit:
    "Photos are from Unsplash. Your website shows the photographer's name, because Unsplash asks for it.",
  check: "Check this photo",
  change: "Change",
  add: "Add photo",
  remove: "Remove",
  description: "Describe the photo",
  descriptionHelp: "This is read out to people who can't see it.",
  noPhoto: "No photo",
  background: "Background",
  photoBy: (name: string) => `Photo by ${name}`,
  yours: "Your photo",
  wrongType: "Use a PNG, JPEG or WebP photo.",
  tooBig: (mb: number) => `Your photo must be ${mb} MB or smaller.`,
};

/** The AI tab. */
export const aiTab = {
  title: "Let AI design it",
  intro:
    "AI picks a style, sections and words from your services, team and hours. It never makes up reviews, prices or claims, and it never sees the answers that customers give when they book.",
  noModel:
    "AI isn't connected, so we use our own free designer instead. You can use it as often as you like.",
  outOfCredits: "You've used this month's AI credits",
  failed: "That didn't work",
  seePlans: "See plans",
  ask: "Ask for a change",
  askHelp: "Say what you'd like in your own words.",
  askLabel: "What to change",
  askPlaceholder: "Make it warmer and add a question about parking",
  apply: "Make the change",
  ideas: [
    "Make it warmer",
    "Add a question about parking",
    "Move reviews higher",
    "Use the bold style",
    "Make the headline shorter",
  ],
  fresh: "Get a new design",
  freshHelp: "This starts again from your business details. History keeps the design that you have now.",
  feel: "What should it feel like?",
  feelPlaceholder: "Calm and welcoming, for families",
  website: "Your current website",
  websiteHelp: "We read it for facts about your business.",
  websitePlaceholder: "https://",
  generate: "Design my website",
  replaceTitle: "Replace your design with a new one?",
  replaceBody: "History keeps the design that you have now, so you can go back to it.",
  replaceConfirm: "Get a new design",
  recent: "Recent AI changes",
  newDesign: "New design",
  aiChange: "Changed by AI",
  version: (n: number, when: string) => `Version ${n} · ${when}`,
};

/** After AI has changed something. */
export const aiReview = {
  label: "AI changes",
  changed: "Here's what changed",
  same: "Nothing changed",
  noModel: "Our own designer made this, without AI.",
  keep: "Keep",
  ok: "OK",
  undo: "Undo",
  undone: "Change undone",
  undoTitle: "Undo what AI changed?",
  undoBody: "Your website goes back to how it was before. You'll also lose anything that you changed since.",
  saved: "We saved these changes. Customers see them when you publish.",
};

/** The History tab. */
export const historyTab = {
  title: "History",
  help: "We keep a version each time you save, use AI or go back. Going back to one doesn't change your website until you publish.",
  emptyTitle: "No versions yet",
  emptyBody: "Save or publish your website to add the first one.",
  list: "Versions",
  version: (n: number) => `Version ${n}`,
  online: "Online now",
  editing: "Editing now",
  restore: "Go back to this",
  restoreLabel: (n: number) => `Go back to version ${n}`,
  restoreTitle: (n: number | undefined) => `Go back to version ${n}?`,
  restoreUnsaved: "You'll lose the changes that you haven't saved. History keeps your last saved version.",
  restoreBody: "History keeps the version that you have now.",
  restoreConfirm: "Go back",
  restored: (n: number) => `You're now editing version ${n}`,
  madeBy: {
    owner: "Edited",
    ai_generate: "Designed by AI",
    ai_edit: "Changed by AI",
    restore: "Went back",
    template: "First design",
    seed: "Demo design",
  },
};

/** What we say when a box in the editor needs fixing. */
export const websiteErrors = {
  empty: "Fill this in",
  tooLong: (max: number) => `Use ${max} letters or fewer`,
  oddLetters: "Some of these letters won't work. Type it again.",
  link: "Enter a web address that starts with http:// or https://",
  background: "Choose a background",
  noPhoto: "Choose a photo",
  notUnsplash: "Choose a free photo from the list",
  noCredit: "This photo needs its photographer's name. Choose it again from the list.",
  tooManyHighlights: (max: number) => `You can add up to ${max}`,
  tooManyPhotos: (max: number) => `You can add up to ${max} photos`,
  tooManyReviews: (max: number) => `You can add up to ${max} reviews`,
  tooManyQuestions: (max: number) => `You can add up to ${max} questions`,
  colour: "Choose a colour",
  tooLight: "This colour is too light to see on a white page. Choose a darker one.",
  hardToRead: "Words on this colour would be hard to read. Choose a darker or lighter one.",
};

/** What Google shows for a business that hasn't written its own description. */
export const websiteSearchText = {
  description: (bookings: string, business: string, city: string | null) =>
    `Book ${bookings} online with ${business}${city ? ` in ${city}` : ""}. See free times and choose one.`,
};
