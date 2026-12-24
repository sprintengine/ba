/**
 * The page for each kind of business (`/for/physio` and so on). How we write: docs/writing.md.
 *
 * Each kind of business is its own export, so that its words can be read and loaded on their own. The services, prices
 * and booking questions of the example businesses are in `components/marketing/industries/`, because they have to match
 * what a new business really gets.
 */

export const physio = {
  /** "Ready-made for physios" */
  who: "physios",
  /** "Start with the physio template" */
  template: "physio",
  meta: {
    title: "Online booking for physiotherapy clinics",
    description:
      "Clients book a therapist and a room together, and pay online. Free for up to 100 bookings a month. We don't take a cut of payments. Stripe charges a card fee.",
  },
  hero: {
    eyebrow: "For physiotherapy clinics",
    title: "Book the therapist and the room together",
    description:
      "Clients choose a treatment and a therapist, or whoever is free. They pay when they book, and tell you what's wrong in a private question. We book a therapist and a treatment room together, so neither is ever booked twice.",
    points: [
      "The therapist and the room are booked together",
      "Clients pay in full, straight to your own Stripe account",
      "Answers about their health stay private",
    ],
  },
  features: {
    room: {
      title: "A therapist and a room for every appointment",
      body: "Every appointment books a therapist and a free treatment room. If either is taken, clients don't see that time.",
    },
    choice: {
      title: "Their own therapist, or anyone free",
      body: "Clients can pick the therapist they know. Or they can pick “Any therapist” and see every free time across your team.",
    },
    paid: {
      title: "Paid when they book",
      body: "Clients pay in full when they book, unless you change this. The money goes to your own Stripe account. If someone cancels late, the refund follows the rules you set.",
    },
    privateQuestions: {
      title: "Private questions",
      body: "“What would you like help with?” is a private question. Only your team can see the answer. We leave it out of emails and never send it to AI.",
    },
    gap: {
      title: "Time to write your notes",
      body: "Keep a gap after each session, such as ten minutes, to write your notes and get the room ready. Clients can't book that time.",
    },
    noShows: {
      title: "Fewer missed appointments",
      body: "We email clients the day before, with a link to change the time if your rules allow it. Text reminders cost 9c each, on any plan.",
    },
  },
  preview: {
    questionPlaceholder: "For example: right knee pain when running",
    paymentNote: "Pay securely by card. You can cancel for free up to 24 hours before.",
  },
};

export const carWash = {
  who: "car washes",
  template: "car wash",
  meta: {
    title: "Online booking for car washes and valeting",
    description:
      "Customers book a bay, choose their car size and add extras online. Free for up to 100 bookings a month. We don't take a cut of payments. Stripe charges a card fee.",
  },
  hero: {
    eyebrow: "For car washes and valeting",
    title: "Car wash bookings, priced by the size of the car",
    description:
      "Customers choose a wash and the size of their car. They can add extras, such as wax, and pay a deposit to book the bay. The time and the price change to match, and a bay is never booked twice.",
    points: [
      "Each car size has its own time and price",
      "Extras add their own time and cost",
      "Take a deposit now, and the rest when they collect the car",
    ],
  },
  features: {
    carSize: {
      title: "Prices by car size",
      body: "Set a time and a price for a small car, a family car, and an SUV or van. A bigger job books the bay for longer.",
    },
    extras: {
      title: "Extras that add time",
      body: "Wax or an interior shampoo adds to the price and to the length of the booking. Customers only see times that are long enough.",
    },
    bays: {
      title: "Bookings for each bay",
      body: "Customers choose a time. You see which bay the car is in.",
    },
    deposit: {
      title: "Deposits",
      body: "Take a deposit online and the rest when they collect the car. For a quick wash, you can take full payment online. If someone cancels, the refund follows the rules you set.",
    },
    registration: {
      title: "Know which car is coming",
      body: "Customers give their registration number when they book, so you know the car when it arrives.",
    },
    gap: {
      title: "Time to clean up between cars",
      body: "You get a 10-minute gap after each booking to get the bay ready. Customers don't see the gap.",
    },
  },
  preview: {
    questionPlaceholder: "For example: 241-G-12345",
    paymentNote: "Pay a deposit now, and the rest when you collect the car.",
  },
};

export const musicLessons = {
  who: "music teachers",
  template: "music lessons",
  meta: {
    title: "Online booking for music teachers and schools",
    description:
      "New students book a free trial. Others choose a lesson length and pay online. Free for up to 100 bookings a month. We don't take a cut of payments. Stripe charges a card fee.",
  },
  hero: {
    eyebrow: "For music teachers and schools",
    title: "Let students book their own lessons",
    description:
      "New students book a free 30-minute trial with the teacher they choose. Existing students book 30, 45 or 60 minutes, and pay when they book. You ask for their instrument, level and age, so the teacher can prepare.",
    points: [
      "Free trial lessons, for new students only",
      "30, 45 or 60-minute lessons, each with its own price",
      "The teacher and the practice room are booked together",
    ],
  },
  features: {
    trial: {
      title: "Free trials for new students",
      body: "Only new students are offered the trial lesson, so your regular students can't book a free lesson by mistake.",
    },
    lengths: {
      title: "A price for each lesson length",
      body: "Students choose 30, 45 or 60 minutes. Each length has its own price.",
    },
    questions: {
      title: "Instrument, level and age",
      body: "Students answer these questions when they book, so you know who is coming. For example, a nine-year-old who is new to the guitar.",
    },
    room: {
      title: "A teacher and a room for every lesson",
      body: "Each lesson books a teacher and the practice room, so two teachers never need the room at the same time.",
    },
    paid: {
      title: "Paid when they book",
      body: "Students pay online when they book. The money goes to your own Stripe account.",
    },
    weekly: {
      title: "The same lesson every week",
      body: "Book the same time every week for the whole term, in one go.",
    },
  },
  preview: {
    newStudentHint: "Start with a free trial",
    existingStudentHint: "Book your next lesson",
    paymentNote: "New students get a free trial. You pay for other lessons when you book.",
  },
};

export const gpPractice = {
  who: "GP practices",
  template: "GP practice",
  meta: {
    title: "Online appointment booking for GP practices",
    description:
      "Private and medical card patients book a doctor or nurse online. Free for up to 100 bookings a month. We don't take a cut of payments. Stripe charges a card fee.",
  },
  hero: {
    eyebrow: "For GP practices",
    title: "Online booking, with separate times for medical card patients",
    description:
      "Patients book a doctor or the practice nurse online, and pay at the practice. Private and medical card (GMS) patients each see the right times for them. Only your staff can see the reason for a visit.",
    points: [
      "Separate times for private and medical card patients",
      "Patients pay at the practice, or online if you prefer",
      "Only your staff can see the reason for a visit",
    ],
  },
  features: {
    groups: {
      title: "Private and medical card patients",
      body: "Patients say which group they are in. Medical card (GMS) patients see only the times you keep for them. You choose which times private patients see.",
    },
    pay: {
      title: "Pay at the practice",
      body: "Patients pay at reception, unless you change this. You can ask for a deposit or full payment online for any service.",
    },
    reason: {
      title: "The reason for a visit stays private",
      body: "Patients can choose to say why they are coming. Only practice staff can see it. We never put it in emails or send it to AI.",
    },
    doctorsAndNurse: {
      title: "Doctors and the practice nurse",
      body: "Patients choose the doctor they want to see. They book blood tests, smear tests and vaccinations with the nurse.",
    },
    short: {
      title: "Ten and fifteen-minute appointments",
      body: "Short appointments follow one another, so the day fills up without gaps. You choose how late a patient can book.",
    },
    staff: {
      title: "A sign-in for each member of staff",
      body: "Each clinician sees their own appointments, and admins see everything. We keep a record of every change and who made it.",
    },
  },
  preview: {
    privateHint: "Standard consultation fee",
    medicalCardHint: "Times kept for medical card patients",
    questionPlaceholder: "A short note helps the doctor prepare",
    paymentNote: "Pay at the practice. You can cancel online up to 4 hours before.",
  },
};

/** The parts that every one of these pages shares, from top to bottom. */
export const industryPage = {
  hero: {
    start: (template: string) => `Start with the ${template} template`,
    pricing: "See pricing",
    facts: [
      { value: "0%", label: "is our cut of your payments. Stripe charges a card fee" },
      { value: "€0", label: "to start, with no card needed" },
      { value: "Minutes", label: "from signing up to sharing your link" },
    ],
    tryIt: (customers: string) => `Try it. This is the booking page that your ${customers} would see.`,
  },
  template: {
    eyebrow: "The template",
    title: (who: string) => `Ready-made for ${who}`,
    description:
      "You start with typical services, prices, opening hours and booking questions. Change anything that doesn't suit you.",
    words: { booked: "Who or what is booked", customers: "Who books", bookings: "What they book" },
    wordsNote: "Your booking page and dashboard use these words.",
    depositOnline: (amount: string) => `${amount} deposit online`,
    payment: {
      full: "Pay online",
      deposit: "Deposit online",
      at_venue: "Pay in person",
      free: "No payment needed",
    },
  },
  features: {
    eyebrow: "Features",
    title: (who: string) => `What it does for ${who}`,
    comingSoon: "Coming soon",
  },
  steps: {
    eyebrow: "How it works",
    title: "Three steps to your first booking",
    signUp: {
      title: "Sign up and choose the template",
      body: (resources: string, who: string) =>
        `Your ${resources}, services, opening hours and questions are already filled in for ${who}.`,
    },
    change: {
      title: "Make it yours",
      body: "Add your team's names, and change the prices and hours. Set your cancellation rules, and connect Stripe to take payments.",
    },
    share: {
      title: "Share your link",
      body: (customers: string) =>
        `Put bookanything.ie/your-name on your website and social media. ${customers} can book in under a minute.`,
    },
  },
  others: { eyebrow: "Other templates", title: "Templates for other kinds of business" },
  closing: {
    title: (template: string) => `Start with the ${template} template`,
    description:
      "Free for up to 100 bookings a month, with no card needed. We don't take a cut of payments. Stripe charges a card fee.",
    action: "Start for free",
  },
  notFoundTitle: "Kinds of business",
};

/** The picture that shows when someone shares a link to one of these pages. */
export const industryShareImage = {
  alt: "Online booking with bookanything",
  title: "Let your clients book online",
  subtitle:
    "Free for up to 100 bookings a month. We don't take a cut of payments. Stripe charges a card fee.",
};

/** The example booking page that a visitor can try. */
export const industryPreview = {
  customerType: (customer: string) => `${customer} type`,
  service: "Service",
  carSize: "Car size",
  length: "Length",
  extras: "Extras",
  any: "Any",
  dateAndTime: "Date and time",
  medicalCardTimes: "Times kept for medical card patients",
  date: "Date",
  time: "Time",
  privateAnswer: "Private",
  free: "Free",
  button: {
    free: (service: string) => `Book free ${service}`,
    deposit: (amount: string) => `Pay ${amount} deposit`,
    inPerson: (booking: string) => `Book ${booking}`,
    full: (amount: string) => `Pay ${amount} and book`,
  },
  booked: {
    payNext: "Next, your customer pays by card",
    confirmed: (booking: string) => `${booking} confirmed`,
    detail: (service: string, date: string | null, time: string) =>
      `${service}${date ? ` · ${date}` : ""} at ${time}`,
    note: (booking: string) =>
      `This is only an example, so nothing is booked. Your customers get an email with a link to change or cancel their ${booking}.`,
    startOver: "Start again",
  },
};
