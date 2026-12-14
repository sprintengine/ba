# Set up a business through an agent

Status: approved by the owner to build before launch.

An owner should be able to paste one prompt into their AI assistant and come
out with a business that is ready to take bookings. Today they can't. The
business MCP refuses a person who isn't a member of a business yet, and it has
no tools for creating a business, its services, its staff or its details. So
SKILL.md has to send the owner to the sign-up form first.

This spec closes that gap. Each numbered rule becomes a backend test, a
simulation check, or both, and the rule's number goes in the test's name.

## How it fits what is there

The business MCP serves the in-app assistant's tools (`ToolRegistry`) to a
member's own AI app. Each tool takes a `business` argument, runs as the member
with their role, and goes through the same commands as the dashboard. A write
doesn't happen straight away. It is stored as a proposal, and it happens when
the member approves it, or when the app calls `confirm_action` for a change
that the business lets apps make.

The new tools follow the same pattern. Adding a tool to `ToolRegistry` also
gives it to the in-app assistant, so both get the setup tools.

## Rules

### Connecting with no business

**A1.** A signed-in person who isn't a member of any business can connect an
agent to the business MCP. The consent page tells them that the app will be
able to create a business for them and then manage it. Today this is refused
in `AuthorizationEndpoint.businessesFor`.

**A2.** Signing in on the consent page is the normal sign-in, so a new person
can sign up there with one click, through Google or email. No separate
sign-up form is needed.

**A3.** A connection reaches every business that the person belongs to at the
moment of each call. So a connection made with no business reaches the
business that the person creates through it, and any business that they
create or join later. This is how every connection already works: a grant
records the person, the app and the scopes, never a list of businesses, and
each call reads the person's memberships afresh. The consent page has always
said "and any you join later".

### Creating the business

**A4.** A new tool, `create_business`, creates a business with the person as
its owner, on the Free plan. It takes the business's name and a short
description of what it does. It can also take its website, country, time zone,
address, phone and contact email.

**A5.** `create_business` uses the same setup as the sign-up form
(`SetupInstaller`). It drafts the services, opening hours and policies from
the description and the website. A business that an agent creates is the same
as one that the sign-up form creates.

**A6.** `create_business` acts at once, without a proposal, because it creates
something new and touches nothing that exists. A person can create at most 3
businesses a day through agents.

### The setup tools

**A7.** These tools are added. Each one is for owners and admins only, unless
it says otherwise.

| Tool | What it does |
| ---- | ------------ |
| `update_business_details` | The name, the description (which is the booking page's text), the address, the phone, the contact email and the website. |
| `create_service` | A new service, with its name, length, price, buffer, and the staff or resources that it needs. |
| `archive_service` | Takes a service off the booking page. Existing bookings stay. |
| `add_staff` | A member of staff who can be booked, with their working hours and the services that they do. No sign-in is needed for them. |
| `remove_staff` | Takes a member of staff off the booking page. Existing bookings stay. |
| `create_resource` | A room or a piece of equipment that services need, with the hours when it can be booked. |
| `invite_member` | Invites someone by email to sign in to the business, with a role. |
| `update_policies` | The notice period, how far ahead people can book, the cancellation window and the late refund, how long a hold lasts, whether customers may cancel or move bookings, and whether bookings need approval. There is no setting for the whole business for approval, so that one sets each active service's own setting. |
| `start_payments_setup` | Owners only. Returns the link to the business's payments page on bookanything, where the owner starts Stripe's onboarding, and whether payments already work. |
| `get_booking_page` | For any member. Returns the booking page's link, whether it is taking bookings, and what is missing if it isn't. |

**A8.** Every value is checked in the same way as the dashboard checks it.
The tools call the dashboard's own commands. They don't write to the database
themselves.

### Approval

**A9.** While a business has never taken a booking, its setup tools apply when
the agent calls `confirm_action`, after showing the change to the owner. The
setup tools are the writes in A7 except `invite_member`, together with the
existing `update_service` and `update_opening_hours`, which step 3 of A13
needs to fix the draft. `invite_member` always needs the owner's approval,
even when the owner auto-approves settings, because it gives a person access to the business and to the customers that it
will have. The
owner doesn't have to open each proposal on bookanything. A new business has
no customers yet, so there is nothing for a wrong change to break, and setup
would otherwise mean approving a dozen proposals one by one.

**A10.** Once a business has taken its first booking, the setup tools follow
the normal rules for proposals, like every other write. The rule is checked
again when the app confirms, so a proposal made before the first booking and
confirmed after it waits for the owner's approval.

### What the agent can't do

**A11.** The agent can't finish payments setup, because Stripe needs the owner
in person for identity checks. It gives the owner the link from
`start_payments_setup`. That link is the payments page on bookanything, not a
link to Stripe itself: Stripe's onboarding links last minutes and work once,
and the payments page starts onboarding for the owner, signed in.

**A12.** The agent can't pay for a plan. It can point the owner to the billing
page.

### SKILL.md

**A13.** SKILL.md walks the agent through the whole setup:
1. connect;
2. create the business from what the owner says;
3. check the drafted services, hours and staff with the owner, and fix them;
4. give the owner the payments link and the booking page's link.

The sign-up form stays for owners who don't use an agent.

## How it is tested

- **Backend tests** for every tool. Each test checks the role that it needs,
  the dashboard's checks on its values, and the approval rules in A9 and A10.
- **A backend test for A1 to A3:** a person with no business connects, creates
  a business, and the connection reaches it. Then a second connection made by
  a member doesn't reach a business that is created later.
- **The simulation gets a new bot, an owner who sets up through an agent.** It
  connects with no business and creates one through the MCP. It adds services,
  staff and hours, and changes the policies. Then the customer bots book it,
  like any other business. The simulation's invariants must hold for these
  businesses exactly as they do for the others. A new invariant checks that a
  business set up through the MCP is bookable once it has a service and
  opening hours.
- **An end-to-end test** of the consent page for a person with no business.

## Decisions

Each decision is written with the pushback that came before it.

- **Build it now, before launch.** Claude recommended launching with SKILL.md
  sending owners to the sign-up form, and adding the setup tools afterwards,
  because the form already drafts a business with AI in a couple of minutes.
  The owner chose to build the tools now, because signing up as simply as
  possible is crucial.
- **auth.md waits.** auth.md is an open protocol that lets an agent create an
  account on a person's behalf. The owner asked about it. Claude recommended
  waiting. It was published in May 2026, and it isn't clear yet that the main
  assistant apps support it. With A2, a new person already signs up with one
  click on the consent page. It is on the roadmap as a later item.
- **Setup changes apply on confirm until the first booking (A9).** This is
  Claude's call, made so that setup doesn't turn into a dozen approvals. The
  normal rules return with the first booking, when there are customers to
  protect.

## Changes made while building

The builder changed these rules to fit the code. Each change is the simplest
way to meet the goal.

- **A3.** The rule assumed that a member's connection reaches only the
  businesses listed at consent. It doesn't: a connection reaches every
  business that the person belongs to at each call. The rule now says so, and
  nothing new was built for it.
- **A7.** There is no separate text for the booking page: it shows the
  business's description. `start_payments_setup` gives the payments page on
  bookanything rather than a Stripe link (see A11). `add_staff` takes the
  services that the person does, because staff who belong to no service can't
  be booked. `create_resource` takes hours, because a room without hours makes
  every service that needs it unbookable. "Whether bookings need approval" sets
  each active service, because that is where the setting lives.
- **A9.** `invite_member` is left out of the setup tools, and the existing
  `update_service` and `update_opening_hours` are added to them.
