# Website claims

Status: draft, waiting for the owner's approval.

This spec lists what the marketing website says, and why each claim is true.
A claim that is not true yet is either changed or left out until it is.

## Rules

### Lead with the free plan

**W1.** The home page and the pricing page open with the free plan: 100
bookings a month for free, with as many services and staff as the business
needs, and no card required to start.

**W2.** The site says plainly that we never charge for each member of staff,
on any plan.

**W3.** The site makes specific claims, such as "100 bookings a month free",
and no comparative claims, such as "the most generous free plan". A
comparative claim has to be proved, and it goes out of date when anyone else
changes their prices.

**W4.** The prices and limits on the site come from one list,
`frontend/src/components/marketing/plans.ts`, and match pricing.md. Today the
site says Pro EUR 10 and Business EUR 49. Those change to Growing EUR 19 and
Busy EUR 99.

### Fees on payments

**W5.** The site never says or suggests that taking payments is free.
Wherever it says "0% platform fee", it also says that Stripe's card fees
apply. Today it says "0% platform fee" on its own in the home page, the
pricing page, the industry pages, the page descriptions and the share images.

**W6.** The pricing page's question "What does 0% platform fee mean?" says
what Stripe charges for a European card, and links to Stripe's pricing page.

### Payment logos

**W7.** The logo strip shows only the ways to pay that work on a real
booking's payment page today: cards (Visa and Mastercard), Apple Pay and
Google Pay.

**W8.** Adyen and Mollie are removed, because we have no plan to support them.

**W9.** Klarna, Revolut Pay and PayPal show with a small "Coming soon" tag.
Each tag is removed once that method is switched on for connected accounts in
Stripe, and a test booking has been paid with it.

### Irish-owned and EU storage

**W10.** The home page and the pricing page say "Irish-owned" and "Your
bookings and customer data are stored in the EU". Both are true once the
production database is in AWS Frankfurt, as docs/deployment.md plans.

**W11.** A small Irish mark sits beside that line: a shamrock or the tricolour.
Never the harp, which is the state's emblem and is protected from use in
business branding.

**W12.** The site says "GDPR compliant" only once the data processing
agreement is published (see legal.md). Until then it says "built for GDPR",
because the terms still say that the agreement is "to be published".

### The beta

**W13.** A small pill that says "Beta" sits beside the logo, in the website's
header and in the dashboard.

**W14.** The pricing page says that businesses that start a paid plan during
the beta get 50% off for their first 12 months (pricing.md P17).

**W15.** The pill and the offer come and go with the one beta setting in
pricing.md P18.

### Set up by your agent

**W17.** The home page's hero shows a pill just under the sign-up button. The
pill holds a row of agent logos, a one-line prompt and a "Copy prompt" button.
The prompt reads "Set up online booking for my business:
bookanything.ie/SKILL.md". Sign-up stays the main action, because most owners
don't have an agent set up yet.

**W18.** `bookanything.ie/SKILL.md` is a public file, written for an agent to
read. It says what bookanything is, how to connect to its MCP server, and how
to set up a business once connected: details, services, hours, staff and
payments. It tells the agent to ask the owner before it changes anything.

**W19.** The file covers two kinds of agent. A chat app, such as Claude or
ChatGPT, can't add a connector by itself, so the file gives it the exact
clicks to walk the owner through. A coding agent, such as Claude Code, Codex
or Cursor, can add the server with one command, so the file gives it that
command.

**W20.** The pill shows a logo only for an agent whose steps in the file have
been tried and work. Clicking a logo does nothing special. The prompt is the
same for every agent.

### Branding on the free plan

**W16.** The pricing page says that the paid plans remove the "Booked with
bookanything" badge. This is already true in the code.

## How it is checked

- A test fails if any page says "0% platform fee" without the words about
  Stripe's card fees nearby (W5).
- The prices in the page tests come from `plans.ts`, so the pages and the
  plans can't drift apart (W4).
- Before each "Coming soon" tag is removed, a test booking is paid with it on the
  sandbox (W9).

## Decisions

Each decision is written with the pushback that came before it.

- **"Irish-owned", not "a small local team".** Claude suggested a line about a
  small local team. The owner preferred "Irish-owned", which is shorter and
  says what matters.
- **"Built for GDPR" until the agreement is published.** The owner asked
  whether we can say "fully GDPR compliant". Claude pushed back that
  compliance needs the data processing agreement, which isn't published yet,
  and that claiming it early would be a false claim. The owner agreed to wait.
- **A copy-prompt pill that points at SKILL.md.** The owner asked for a pill
  like the one on a well-known developer tool's home page. Claude pushed back
  that a plain prompt does nothing in a chat app, which can't add a connector
  by itself, and most of our owners use chat apps. Pointing the prompt at a
  SKILL.md file answers that: a chat app reads it and walks the owner through
  the clicks, and a coding agent runs the command. Claude kept the sign-up
  button as the hero's main action, with the pill under it.
- **Remove Adyen and Mollie, and tag the rest "Coming soon".** The owner asked
  for this once Claude checked that the app supports only cards, Apple Pay and
  Google Pay today.
