# Plans and pricing

Status: draft, waiting for the owner's approval.

This spec says what each plan costs and what it includes. Each numbered rule
becomes a backend test, a simulation check, or both. The rule's number goes in
the test's name, so that a failing test points back here.

## Why the plans look like this

Bookings are what cost us money: each one sends emails, stores data and may
send texts. Staff, services and resources cost us almost nothing. So the plans
are limited by bookings only. We never charge for each member of staff, and
that is the main thing that sets bookanything apart.

The free plan leads. It has to be good enough that a small business can run on
it for good, because word of mouth from free users is our cheapest marketing.

## Rules

### The plans

**P1.** There are three plans:

| Plan    | Price a month | Bookings a month |
| ------- | ------------- | ---------------- |
| Free    | EUR 0         | 100              |
| Growing | EUR 19        | 1,000            |
| Busy    | EUR 99        | 10,000           |

Prices are shown without VAT (see legal.md).

**P2.** Every plan has unlimited services, unlimited staff, unlimited resources
and unlimited people who can sign in. The only limit is bookings.

**P3.** An account is one location. A business with two shops opens two
accounts. Several locations under one owner is a later idea, not part of this
spec.

**P4.** The plans are renamed everywhere that a person can see them: the
pricing page, the dashboard's billing page, emails, receipts and Stripe's
product names. The stored values `free`, `pro` and `business` stay as they are,
so that no migration is needed. Only the names that people see change.

### Counting bookings

**P5.** A booking counts towards the month in which it was made, in the
business's own time zone, as it does today. A cancelled booking still counts,
because it still cost us the emails.

### Reaching the limit

**P6.** On Free, the 101st booking in a month is refused, as it is today. The
customer is told to contact the business directly. The owner gets one email
that month to say that the limit was reached, with a link to upgrade.

**P7.** On Growing and Busy, a booking is never refused because of the limit.
A paid business that turns customers away loses money, and it would blame us.

**P8.** When a paid business reaches its limit, the dashboard shows a notice
that says how many bookings over it is and what that will cost. The owner
gets one email when it happens.

### Extra bookings

**P9.** Each booking past a paid plan's limit costs EUR 2 for each 100, rounded
up to the next 100. A Growing business with 1,200 bookings pays EUR 19 plus
EUR 4. A Growing business with 1,001 bookings pays EUR 19 plus EUR 2.

**P10.** Extra bookings are billed once the calendar month has ended in the
business's time zone, after its last holds have settled. A job counts the
month's bookings past the limit, rounds them up to blocks of 100, and creates
one Stripe invoice item on the customer for EUR 2 for each block. Stripe adds
it to the next subscription invoice. A month with no extra bookings creates no
invoice item. The subscription keeps a single item, the plan's price, so the
customer portal can still switch plans.

**P11.** When extra bookings would cost more than moving up a plan, the notice
in P8 says so. Growing with 5,000 bookings would pay EUR 99 in total, which
is the price of Busy.

### Changing plans

**P12.** Upgrading takes effect at once, through Stripe Checkout, as it does
today. Stripe charges the difference for the rest of the month.

**P13.** Downgrading takes effect at the end of the paid month. If the business
already has more bookings this month than the lower plan allows, nothing is
refused. The lower limit starts with the next month.

### What a paid plan adds

These are already true today, and this spec keeps them:

**P14.** Paid plans remove the "Booked with bookanything" badge from the
booking page and from emails.

**P15.** Paid plans are listed on the marketplace.

**P16.** Paid plans can use more AI than the free allowance, billed as the AI
overage.

### The beta offer

**P17.** During the beta, a business that starts a paid plan gets 50% off for
its first 12 months. After that it pays the full price. Stripe holds this as a
coupon with a 12-month duration, applied at plan checkout while the beta is on.

**P18.** The beta is switched on and off with one setting, so that the offer,
the beta pill on the website and the coupon all end together.

## What changes in the code

- `backend/src/main/kotlin/ie/bookanything/business/Plan.kt`: new display
  names, limits of 1,000 and 10,000 for the paid plans, and no member limit on
  Free. Today Free allows only 3 people to sign in, which breaks P2.
- `backend/src/main/kotlin/ie/bookanything/booking/BookingSupport.kt`: refuse
  past the limit only on Free (P6, P7).
- `backend/src/main/kotlin/ie/bookanything/payments/ExtraBookings.kt`: the
  monthly job that bills extra bookings as one invoice item (P10).
- `frontend/src/components/marketing/plans.ts` and the pricing page.
- The dashboard's billing page, for the notice in P8.
- New prices in the Stripe sandbox, and the
  `STRIPE_TEST_PRICE_*` variables in GitHub, so that the nightly simulation
  uses them.

## How it is tested

- Backend tests for P5 to P9 and P13.
- The simulation's plan-limit check changes: a paid business past its limit
  must still take bookings.
- The simulation's member-cap check is removed, because there is no cap.
- The nightly Stripe simulation upgrades businesses to Growing and Busy.

## Decisions

Each decision is written with the pushback that came before it.

- **Bookings only, no caps on staff or services.** The owner first suggested
  limits on staff and appointment types. Claude pushed back that a staff cap
  is charging for each member of staff by another name, and that neither saves
  us any cost. The owner settled on bookings only.
- **Free at 100 bookings, and the paid plans at EUR 19 and EUR 99.** The owner
  suggested tighter limits and prices of 0, 19 and 99. Claude agreed with the
  prices and suggested 100 bookings on Free, because 100 bookings cost us
  about EUR 0.10 in email and a smaller allowance would make the free plan
  look stingy.
- **A soft limit on the paid plans.** Refusing a paying business's customers
  would cost them money and cost us their trust, so going over is charged
  instead.
- **50% off for 12 months, not for life.** A lifetime discount would hold the
  price down for good on our earliest and most loyal customers.
