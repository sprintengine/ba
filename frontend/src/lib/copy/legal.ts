/**
 * The terms and the privacy policy. How we write: docs/writing.md. Why they say what they say: docs/specs/legal.md.
 *
 * These are legal texts, so a change of words can change a promise. Keep the terms that the law gives a meaning, such
 * as "controller", "legitimate interests" and "merchant of record".
 *
 * `[[To be confirmed]]` marks a detail that has to be filled in before we publish. In a section, a plain string is a
 * paragraph. `id` is the end of the section's web address (`/legal/terms#account`), so it never changes.
 */
export type LegalBlock =
  string | { heading: string } | { list: string[] } | { table: { columns: string[]; rows: string[][] } };

export type LegalCopy = {
  title: string;
  summary: string;
  metaTitle: string;
  metaDescription: string;
  sections: { id: string; title: string; body: LegalBlock[] }[];
};

/**
 * Who runs bookanything: "Example Bookings, 1 Example Street, Dublin". It comes from the build's settings because this
 * repository is public, and what is written here stays in its history. Null until both are set.
 */
const name = process.env.NEXT_PUBLIC_COMPANY_NAME?.trim();
const address = process.env.NEXT_PUBLIC_COMPANY_ADDRESS?.trim();
const company = name && address ? `${name}, ${address}` : null;

/** The parts that both pages share. */
export const legalPage = {
  eyebrow: "Legal",
  draftLabel: "Draft notice",
  draft:
    "**Draft, not legally binding.** It hasn't been reviewed by a solicitor and creates no rights or obligations. We'll complete the items marked **[To be confirmed]** before launch.",
  seeAlso: "See also",
  onThisPage: "On this page",
};

export const terms: LegalCopy = {
  title: "Terms of Service",
  summary: "Draft terms between bookanything and the businesses that use it to take bookings.",
  metaTitle: "Terms of Service (draft)",
  metaDescription:
    "Draft terms of service for bookanything. Not yet reviewed by a solicitor and not legally binding.",
  sections: [
    {
      id: "about",
      title: "About these terms",
      body: [
        `These terms will govern the use of bookanything, online booking software provided by ${company ?? "[[legal entity and registered address]]"} (“bookanything”, “we”, “us”).`,
        "They apply to businesses that create an account to take bookings (“you”). People who book with a business use bookanything on that business's behalf. The booking itself is an arrangement between them and the business.",
      ],
    },
    {
      id: "account",
      title: "Your account",
      body: [
        {
          list: [
            "You must be at least 18 and able to act for the business you register.",
            "Keep your sign-in details secure. You're responsible for activity under your account.",
            "You can invite team members as admins or staff. You're responsible for who you give access to, and for removing access when it's no longer needed.",
            "Keep your business details, prices and policies accurate.",
          ],
        },
      ],
    },
    {
      id: "plans",
      title: "Plans and billing",
      body: [
        {
          list: [
            "The **Free** plan includes up to 100 bookings a month and unlimited team members. It shows a small “Powered by bookanything” badge on your booking page.",
            "**Paid plans** are billed monthly, in advance, for each business. Prices don't include VAT. We add VAT where it applies.",
            "**Text reminders** are optional, on any plan. Each text costs 9 cents plus any VAT that applies. We charge them to the card you add, once a month, and never past the monthly cap that you set.",
            "You can upgrade, downgrade or cancel at any time. Cancelling moves you to the Free plan.",
            "We'll give you notice before we change prices for your plan. Notice period: [[To be confirmed]].",
            "Refunds of subscription fees: [[To be confirmed]].",
          ],
        },
        "Current prices are on the [pricing page](/pricing).",
      ],
    },
    {
      id: "payments",
      title: "Payments from your customers",
      body: [
        "To take payments online, you connect your own account with our payment processor. This is currently Stripe, through Stripe Connect. By doing so, you also agree to that processor's terms.",
        {
          list: [
            "**You are the merchant of record.** Payments are made to your account, not ours.",
            "**We charge no platform fee** on payments your customers make. This means that we don't take a cut. The processor charges its own processing fees directly to you.",
            "Refunds are issued automatically. They follow the cancellation policy you set, and are in full when you cancel a booking. Processing fees may not be returned on refunds.",
            "Chargebacks and disputes are between you, your customer and the processor.",
          ],
        },
      ],
    },
    {
      id: "your-customers",
      title: "Your responsibilities to your customers",
      body: [
        {
          list: [
            "You're responsible for the services you provide, your prices and your policies.",
            "Your cancellation and refund policies must be clear to customers. They must comply with consumer law, including applicable Irish and EU consumer protection rules.",
            "Only ask the booking questions you need. If an answer may reveal sensitive information, such as health details, mark the question as sensitive.",
            "Honour bookings made through your booking page, or cancel them promptly with a full refund.",
          ],
        },
      ],
    },
    {
      id: "data",
      title: "Data protection",
      body: [
        "You are the controller of your customers' personal data, and we process it on your behalf. Our data processing agreement [[to be published]] forms part of these terms. The [Privacy Policy](/legal/privacy) explains how we handle data.",
      ],
    },
    {
      id: "ai",
      title: "AI features",
      body: [
        "AI setup writes a draft for you to check. Drafts can contain mistakes, so check services, prices, hours and questions before you publish them. You're responsible for what appears on your booking page.",
      ],
    },
    {
      id: "acceptable-use",
      title: "What you must not do",
      body: [
        "You must not use bookanything to:",
        {
          list: [
            "offer anything illegal, or take bookings you have no intention of honouring;",
            "send spam, or collect data you have no right to collect;",
            "interfere with the service, look for security weaknesses in it without permission, or overload it;",
            "pretend to be another business or person.",
          ],
        },
        "We may suspend accounts that break these rules. Where possible, we'll tell you first.",
      ],
    },
    {
      id: "service",
      title: "Keeping the service running, and changes to it",
      body: [
        "We work hard to keep bookanything available and reliable, but we can't guarantee uninterrupted service. Features described as “coming soon” are plans, not commitments.",
        "We may change or improve the service over time. We will give notice of changes that materially reduce what your plan includes. Service levels: [[To be confirmed]].",
      ],
    },
    {
      id: "ip",
      title: "Who owns what",
      body: [
        "You keep all rights to your content: your business details, logo, descriptions and data. You give us permission to use it only to provide the service. We keep all rights to bookanything itself.",
      ],
    },
    {
      id: "termination",
      title: "Ending your account",
      body: [
        "You can close your account at any time. After you close it, we delete your data in line with the [Privacy Policy](/legal/privacy). How to export your data before you close your account, and when we delete it: [[To be confirmed]].",
      ],
    },
    {
      id: "liability",
      title: "Liability",
      body: [
        "Limitations of liability and indemnities: [[to be drafted with legal advice]]. Nothing in these terms will limit liability that cannot be limited by law.",
      ],
    },
    {
      id: "law",
      title: "Governing law",
      body: [
        "These terms are intended to be governed by the laws of Ireland, with disputes subject to the Irish courts [[To be confirmed]].",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      body: ["Questions about these terms: [hello@bookanything.ie](mailto:hello@bookanything.ie)."],
    },
  ],
};

export const privacy: LegalCopy = {
  title: "Privacy Policy",
  summary:
    "How bookanything handles personal data for the businesses that use it and the people who book with them.",
  metaTitle: "Privacy Policy (draft)",
  metaDescription:
    "Draft privacy policy for bookanything. Not yet reviewed by a solicitor and not legally binding.",
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      body: [
        "bookanything (“bookanything”, “we”, “us”) provides online booking software for businesses at bookanything.ie. This policy explains how we handle personal data when you use the service, whether you run a business on bookanything or book with one.",
        company
          ? `bookanything is run by ${company}. Type of company and registered number: [[To be confirmed]].`
          : "Legal entity, registered number and registered address: [[To be confirmed]].",
      ],
    },
    {
      id: "roles",
      title: "Who is responsible for your data",
      body: [
        "Under the GDPR, who is responsible for your data depends on how you use bookanything:",
        {
          list: [
            "**Businesses using bookanything** are the **controllers** of their customers' data: bookings, contact details and answers to booking questions. They decide what they collect and why.",
            "**bookanything is their processor.** We store and process that data only to provide the service, on the business's documented instructions, under a data processing agreement [[DPA to be published]].",
            "**bookanything is a controller** for the data of people who hold an account with us: business owners, team members and customers who create an account. We are also a controller for billing, security and running our own business.",
          ],
        },
        "If you booked with a business and have a question about your booking data, please contact that business first. We'll help them respond.",
      ],
    },
    {
      id: "data-we-collect",
      title: "Data we collect",
      body: [
        { heading: "If you run a business on bookanything" },
        {
          list: [
            "Account details: name, email address, and sign-in information.",
            "Business details: name, address, opening hours, services, prices, team members and branding.",
            "Billing details for your subscription. Our payment processor handles your card details. We don't.",
          ],
        },
        { heading: "If you make a booking" },
        {
          list: [
            "Your name, your email address and, where the business asks for it, your phone number.",
            "The booking itself: service, time, price, payment status and any changes.",
            "Answers to the business's booking questions, which may include sensitive information.",
            "Payment information, processed by the payment processor on the business's own account. We see the payment status and amount, not your card number.",
          ],
        },
        { heading: "From everyone" },
        {
          list: [
            "Technical data: IP address, browser type, and logs needed to keep the service secure and working.",
            "Messages you send us.",
          ],
        },
      ],
    },
    {
      id: "how-we-use",
      title: "How we use data, and our legal bases",
      body: [
        {
          list: [
            "**To provide the service** (contract): creating bookings, sending confirmations and reminders, taking payments and applying cancellation policies.",
            "**To keep it secure and reliable** (legitimate interests): preventing abuse, fixing faults, and keeping a record of changes.",
            "**To meet legal obligations** (legal obligation): for example, tax and accounting records for our subscriptions.",
            "**To send product news** (consent): only if you choose to get it. You can stop it at any time.",
          ],
        },
        "We do not sell personal data, and we do not use booking data for advertising.",
      ],
    },
    {
      id: "sensitive",
      title: "Sensitive information",
      body: [
        "Some businesses, such as clinics, may ask questions whose answers reveal health information. This is a special category of personal data. The business is responsible for having a lawful basis to collect it.",
        "Answers to questions a business marks as sensitive are:",
        {
          list: [
            "visible only to that business's staff;",
            "left out of confirmation and reminder emails;",
            "never sent to AI models.",
          ],
        },
      ],
    },
    {
      id: "ai",
      title: "AI features",
      body: [
        "When a business uses AI setup, we send the description or website address they provide to our AI model provider. It drafts services, prices and hours. We do not send customer data or sensitive answers to AI models.",
        "Model provider data retention and training settings: [[To be confirmed]].",
      ],
    },
    {
      id: "sub-processors",
      title: "Companies that handle data for us (sub-processors)",
      body: [
        "We use carefully chosen service providers to run bookanything. The list will be published in full:",
        {
          table: {
            columns: ["Service", "Purpose", "Location"],
            rows: [
              ["Hosting and database", "Running the service and storing data", "EU region"],
              ["Sign-in provider", "Sign-in and account security", "[[To be confirmed]]"],
              [
                "Payment processor",
                "Card payments for bookings and our subscriptions",
                "[[To be confirmed]]",
              ],
              [
                "Email delivery provider",
                "Confirmations, reminders and account emails",
                "[[To be confirmed]]",
              ],
              [
                "Text message provider",
                "Text reminders, where a business turns them on",
                "[[To be confirmed]]",
              ],
              ["AI model provider", "AI setup drafts from a business description", "[[To be confirmed]]"],
              ["Error monitoring", "Finding and fixing faults", "[[To be confirmed]]"],
            ],
          },
        },
        "We'll give businesses notice before we add or replace a sub-processor.",
      ],
    },
    {
      id: "transfers",
      title: "Sending data outside the EEA",
      body: [
        "We aim to store and process data within the European Economic Area (EEA). Where a provider processes data outside the EEA, we rely on safeguards recognised under the GDPR, such as the European Commission's Standard Contractual Clauses. Details for each provider: [[To be confirmed]].",
      ],
    },
    {
      id: "retention",
      title: "How long we keep data",
      body: [
        {
          list: [
            "Account and business data: for as long as the account is open, then deleted after [[To be confirmed]].",
            "Booking data: as long as the business keeps it. Businesses can erase a customer's data at any time.",
            "Billing records: as long as tax law requires.",
            "Security logs: [[To be confirmed]].",
          ],
        },
      ],
    },
    {
      id: "rights",
      title: "Your rights",
      body: [
        "Under the GDPR you have the right to:",
        {
          list: [
            "access the personal data held about you;",
            "have inaccurate data corrected;",
            "have your data erased;",
            "restrict or object to certain processing;",
            "receive your data in a portable format;",
            "withdraw consent at any time, where we rely on consent.",
          ],
        },
        "To use these rights, contact us. For booking data, contact the business you booked with. You can also complain to the Data Protection Commission in Ireland, or the supervisory authority where you live.",
      ],
    },
    {
      id: "security",
      title: "Security",
      body: [
        "Data is encrypted in transit. Each business's data is kept separate from every other business's. Access is limited by role, and changes are recorded in an audit log. Further detail on our security measures: [[To be confirmed]].",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      body: [
        "We use cookies and similar storage that are strictly necessary for signing in and keeping you signed in. We don't use advertising cookies. If we add analytics, we'll update this section and ask for consent where required. Full cookie list: [[To be confirmed]].",
      ],
    },
    {
      id: "children",
      title: "Children",
      body: [
        "bookanything is not directed at children. Where a booking is for a child, such as a music lesson, the parent or guardian makes it and provides the information.",
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: [
        "We'll post any changes here. For significant changes, we'll also tell account holders by email.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      body: [
        "Questions about privacy: [hello@bookanything.ie](mailto:hello@bookanything.ie).",
        company
          ? `Postal address: ${company}. Data protection contact: [[To be confirmed]].`
          : "Data protection contact and postal address: [[To be confirmed]].",
      ],
    },
  ],
};
