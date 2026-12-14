# Text reminders

Status: draft, waiting for the owner's approval.

This spec says how text reminders are switched on, what they cost and how
they are billed. Each numbered rule becomes a backend test, a simulation
check, or both.

## Why texts are charged for

Email reminders cost us next to nothing, so they are free on every plan. A text
costs us about 7.8 US cents through Twilio for each 160 characters, and more if
it runs long. A business that sends 1,000 reminders a month would cost us more
than the Growing plan's price. So texts are charged for each one sent, at a
small margin over our cost.

## Rules

### Switching texts on

**S1.** Text reminders are off until the owner switches them on. To switch
them on, the owner adds a card in the dashboard. This works on every plan,
Free included.

**S2.** Adding the card saves it in Stripe for later payments, using Checkout
in setup mode. No money is taken when the card is added.

**S3.** The owner sets a monthly spending cap for texts when switching them
on. The default is EUR 20, which is about 220 texts.

### What is sent

**S4.** One text goes out for each booking that has a phone number, at the
same time as the email reminder. No other texts are sent.

**S5.** Every reminder fits in one text: 160 characters or fewer, using only
characters from the standard text alphabet. To make that true:

- the manage link is a short link, not the full signed address;
- letters with a fada are swapped for plain letters, in texts only, because a
  single fada makes the whole text use a different alphabet that fits only 70
  characters;
- a long business name or service name is shortened to fit.

Today's reminder is about 177 characters, which makes it two texts, or three
with a fada.

**S6.** The text is sent from the sender name "bookanything", which is free to
use in Ireland. Replies are not read.

### What it costs

**S7.** Each text costs the business 9 cents, plus VAT where it applies.

**S8.** A month's texts are billed once that calendar month has ended in the
business's time zone, as one Stripe invoice item for the month, with an
idempotency key so that a retry never bills twice. On a paid plan the item
goes on the plan's next invoice. A business without a plan gets an invoice of
its own, which is finalized and charged to the card at once.

**S9.** A text that Twilio rejects, or that never leaves Twilio, is not charged
for. The count comes from our own record of each text that Twilio accepted.
Texts that Twilio accepts but then fails to deliver are still counted, until
Twilio's status callbacks are handled.

### The cap

**S10.** When the texts sent this month reach the cap, no more texts are sent
until the next month. Email reminders carry on as normal. The cap is checked
before each text, from the same record of accepted texts.

**S11.** The owner gets one email when 80% of the cap is used, and one when
the cap is reached, each with a link to raise it.

**S12.** If a payment for texts fails, texts stop until the card is fixed. The
owner is emailed. Email reminders carry on.

### What changes from today

**S13.** Today, every paid business with Twilio set up gets texts for free,
although the pricing page says that texts are charged at cost. After this
spec, texts go only to businesses that have switched them on with a card, on
any plan.

## What changes in the code

- `backend/src/main/kotlin/ie/bookanything/notifications/NotificationHandler.kt`:
  send a text only when texts are switched on, the card is good and the cap
  is not reached, and record each text that Twilio accepts.
- A job each hour that bills last month's texts (S8).
- A short link for managing a booking, and the text builder for S5.
- A card on file for a business, which needs a Stripe customer for Free
  businesses too. Today only paid businesses have one.
- The dashboard: switching texts on, the cap, and this month's count and cost.
- The Twilio account and the sender name, set on the server as
  `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM`.

## How it is tested

- A unit test for S5, with the longest business name, the longest service
  name and every letter with a fada.
- Backend tests for S9, S10 and S12.
- Backend tests for the bill: an invoice item on a paid plan, and on Free an
  invoice of its own that is finalized and paid.
- A Stripe contract test, against the sandbox, that a Free invoice for texts
  is really created and paid, and that a declined card leaves it open until a
  new card pays it.
- The simulation can't send texts until Twilio is set up, so it doesn't check
  texts yet.

## Decisions

Each decision is written with the pushback that came before it.

- **9 cents a text.** Claude suggested 10 cents. The owner chose 9 cents,
  because it reads better and still leaves a margin of about 25% when every
  text fits in one.
- **A card on file, billed monthly, with a cap.** The owner first suggested
  prepaid top-ups. Claude pushed back that a forgotten top-up would stop
  reminders without the owner noticing, which is the failure that reminders
  exist to prevent. A card with a cap protects the owner from a surprise bill
  in the same way. The owner chose the card.
- **One invoice item a month, not a billing meter.** The spec first said
  that each text is reported to a Stripe billing meter. A meter needs a
  metered price on the subscription, which would give each subscription a
  second item and break the customer portal's plan switching, and a Free
  business has no subscription for it to go on. The decision was to bill
  texts as extra bookings are billed: one invoice item for each business each month,
  created after the month ends. On Free that item goes on an invoice of its
  own, so that it is really charged and not left pending.
- **Texts on every plan, not only the paid ones.** Texts are paid for one by
  one, so there is no reason to keep them from Free businesses, and it keeps
  the free plan generous.
