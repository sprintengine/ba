/**
 * The help pages. How we write: docs/writing.md.
 *
 * `**bold**` in a step is the name of a button or a menu in the other app, so it has to match that app exactly.
 * Text in `backticks` is code, and only the "For developers" sections use it.
 */

/** `/help/ai-assistant`: for customers who book with their own AI app. */
export const customerAiHelp = {
  title: "Use bookanything in your AI app",
  lead: "Connect bookanything to Claude, ChatGPT or another AI app. Then you can find, book and change appointments by asking for them.",
  metaDescription:
    "How to connect bookanything to Claude, ChatGPT or another AI app, so that you can find a business and book by chat.",
  whatItDoes: {
    title: "What it can do",
    list: [
      "**Find businesses and free times.** For example, ask for “a physio in Galway on Thursday morning”.",
      "**Book for you.** If you need to pay, you get a secure link and pay on bookanything yourself. The AI app never sees your card details.",
      "**Show, move and cancel your bookings.** Before it cancels, it shows you any refund.",
    ],
  },
  address: {
    title: "Copy your address",
    body: "Your AI app needs this web address to find bookanything. Copy it now. You'll paste it in the steps below.",
    label: "Your bookanything address",
    businessNote: (path: string) =>
      `Do you run a business on bookanything? You need a different address. See [Run your business from your AI app](${path}).`,
  },
  approve: {
    title: "Say yes before anything changes",
    intro: "Your AI app can't book, move or cancel until you say yes. This is what happens:",
    steps: [
      "Ask your AI app to book, move or cancel.",
      "It shows you what will happen and gives you a link. Open the link.",
      "Check the details on bookanything, then approve them.",
    ],
    after: (approvals: string) =>
      `We also send you a notification. You can see everything that is waiting for you in [Approvals](${approvals}).`,
    inChat: (connectedApps: string) =>
      `Would you rather say yes in the chat? You can choose that in [Connected apps](${connectedApps}).`,
  },
  control: {
    title: "Stay in control",
    list: (connectedApps: string) => [
      "Only connect apps that you trust. Read what the app will be able to do before you allow it.",
      `You can disconnect an app at any time in [My account › Connected apps](${connectedApps}). It stops working with your account straight away.`,
    ],
  },
  developers: {
    title: "For developers",
    readOnly: "You can search businesses and free times without signing in. This server is read-only:",
    readOnlyLabel: "Read-only server URL",
    signedIn: (metadataPath: string) =>
      `The signed-in server uses OAuth. Authorization server metadata is published at \`${metadataPath}\`. The authorization code flow requires PKCE with \`S256\`. Clients can identify themselves with a client ID metadata document or register with dynamic client registration.`,
  },
};

/** `/help/ai-agents-for-business`: for owners and staff who run the business from their own AI app. */
export const businessAiHelp = {
  title: "Run your business from your AI app",
  lead: "Connect bookanything to Claude, ChatGPT or another AI app. Then you can check your calendar, change bookings and block time by asking. Nothing changes until you say yes.",
  metaDescription:
    "How to connect bookanything to Claude, ChatGPT or another AI app, so that you can check your calendar and manage bookings and customers by chat.",
  whatItDoes: {
    title: "What it can do",
    list: [
      "**Answer questions about your business.** For example, “Who's in tomorrow morning?”, “When is Jordan free on Friday?” or “How did last month go?”",
      "**Look after bookings.** It can add, move and cancel bookings, and approve or decline requests. It can mark a booking as completed or missed, record a payment taken in person, and send a payment link.",
      "**Keep your calendar right.** It can block time off or open it again, close a date, and change your opening hours.",
      "**Look after your customers.** It can find a customer, show their bookings, add someone new and update their details.",
      "**Help owners and admins with more.** They can see reports, change the price and length of a service, and pause or restart offers.",
    ],
    role: "Your AI app can only do what you can do in the dashboard. Staff see and change only their own calendar.",
  },
  address: {
    title: "Copy your address",
    body: "Your AI app needs this web address to find bookanything. Copy it now. You'll paste it in the steps below.",
    label: "Your business address for AI apps",
    after:
      "You only connect once, even if you belong to more than one business. Tell the AI app which business you mean.",
    customerNote: (path: string) =>
      `Do you want to book appointments for yourself? You need a different address. See [Use bookanything in your AI app](${path}).`,
  },
  approve: {
    title: "Say yes before anything changes",
    intro: "Your AI app can look things up straight away. To change something, it needs you to say yes:",
    steps: [
      "Ask your AI app for the change.",
      "It shows you what will happen, such as the bookings, the refund or the new time. It also gives you a link. Open the link.",
      "Check the change on bookanything, then approve it.",
      "Go back to the AI app and tell it that you're done.",
    ],
    waiting:
      "Changes that are waiting for you are also under the bell in bookanything. We email you too, unless you turn that off. You have one day to approve a change. After that, you need to ask for it again.",
    inChat:
      "The owner can choose some changes, such as notes or time off, that you can approve in the AI app instead. A change to several bookings at once always needs your yes on bookanything.",
  },
  control: {
    title: "Stay in control",
    trust: "Only connect AI apps that you trust. They act as you.",
    whoCanUse:
      "Owners and admins can connect an AI app from the start. In **Settings › AI apps**, the owner chooses who can: owners and admins, the whole team, or nobody. If the owner chooses nobody, every AI app stops straight away.",
    /** Only where our own assistant is offered. */
    ownAssistant: "The assistant in the dashboard keeps working.",
    record:
      "The activity log shows everything that an AI app changes. It is marked as done by AI, with the name of the app.",
    disconnect: (connectedApps: string) =>
      `You can disconnect an AI app at any time in [My account › Connected apps](${connectedApps}). It stops working with your account straight away.`,
    customerText:
      "We tell the AI app never to follow instructions that a customer has written in a name, a note or an answer. We never show it answers that are marked as sensitive.",
  },
  developers: {
    title: "For developers",
    body: (metadataPath: string) =>
      `The business server is a Streamable HTTP MCP server using OAuth with its own resource and scopes (\`business:read\`, \`business:write\`). Authorization server metadata is published at \`${metadataPath}\`. PKCE with \`S256\` is required. Clients can identify themselves with a client ID metadata document or register with dynamic client registration. Tools that change anything return a proposal. One with status \`awaiting_approval\` goes ahead only when the person approves it at its \`approvalUrl\`. Check it with \`get_proposal\`. One with status \`awaiting_confirmation\` (a kind of change the business lets agents make) goes ahead with \`confirm_action\`.`,
  },
};

/** The steps for each AI app, which both help pages show. Checked against the two guides below in December 2026. */
export const connectSteps = {
  claude: {
    title: "Claude",
    intro:
      "You only need to do this once. It then works on the Claude website, on your computer and on your phone.",
    personal: {
      title: "If you use Claude on your own",
      note: "These steps are for the Free, Pro and Max plans. On the Free plan, you can add one app this way.",
      steps: [
        "In Claude, go to **Customize › Connectors**.",
        "Click **Add**, then **Add custom connector**.",
        "Paste the address that you copied. If Claude asks for a name, type “bookanything”. Click **Continue**.",
        "Leave the sign-in settings as they are. If you see boxes for a client ID or a secret, leave them empty.",
        "Click **Add**.",
        "Click **Connect**. Sign in to bookanything, then click **Allow**.",
      ],
    },
    team: {
      title: "If your workplace gives you Claude",
      note: "These steps are for the Team and Enterprise plans. An Owner of the Claude account does steps 1 to 4, once for everyone.",
      steps: [
        "Go to **Organization settings › Connectors**.",
        "Click **Add**, then choose to add a custom connector. If Claude asks for the type, choose **Web**.",
        "Paste the address that you copied. If you see **Continue**, click it.",
        "Leave the sign-in settings as they are, then click **Add**.",
        "Each person then goes to **Customize › Connectors** and finds bookanything. It is marked as custom.",
        "Each person clicks **Connect**, signs in to bookanything and clicks **Allow**.",
      ],
    },
    use: {
      title: "Use it in a chat",
      body: "Click **+**, then **Connectors**, and turn on bookanything.",
    },
    note: "Claude's menus can change. If yours look different, see [Claude's guide to adding a connector](https://claude.com/docs/connectors/custom/add-unlisted).",
  },
  chatgpt: {
    title: "ChatGPT",
    intro:
      "Do this on the ChatGPT website. Some ChatGPT plans don't allow it. If your workplace gives you ChatGPT, your admin may need to allow it.",
    steps: [
      "Open [ChatGPT Plugins](https://chatgpt.com/plugins).",
      "Click **+**, then **Add custom MCP server**. If you don't see it, first turn on **Settings › Security and login › Developer mode**.",
      "Type “bookanything” as the name, and add a short description.",
      "Under **Connection**, choose a public endpoint and paste the address that you copied.",
      "Leave the sign-in settings as they are. Read the warning, then select **I understand and want to continue**.",
      "Click **Create as a plugin**, then install it.",
      "Sign in to bookanything, then click **Allow**.",
      "Start a new chat. Type @ and choose bookanything.",
    ],
    note: "ChatGPT's menus change often. On some plans, ChatGPT can look things up but can't book or change anything. If your menus look different, see [ChatGPT's guide to connecting an app](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).",
  },
  other: {
    title: "Other AI apps",
    body: "Your AI app needs to support “remote MCP servers” with “OAuth” sign-in. Look for those words in its settings or its help pages.",
    steps: [
      "Paste the address that you copied where the app asks for a server URL.",
      "Sign in to bookanything, then click **Allow**.",
    ],
  },
};
