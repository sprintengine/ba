# How we write

These rules cover every word that a person sees: the website, help pages, emails, texts and the mobile app. Our readers
run a salon or book a haircut. They don't know how software works, and they shouldn't need to.

## Where the words live

The website's words are in `frontend/src/lib/copy/`, one file for each area. To change what a page says, change it there.

| File | Holds |
|---|---|
| `marketing.ts` | the home page, pricing, and the parts that marketing pages share |
| `industries.ts` | the page for each kind of business |
| `help.ts`, `legal.ts` | the help pages; the terms, privacy and other legal pages |
| `booking.ts` | booking, changing and cancelling as a customer |
| `explore.ts` | finding a business |
| `dashboard.ts` | the owner's overview, calendar, bookings, customers and reports |
| `services.ts` | services, staff and rooms, opening hours and offers |
| `settings.ts` | settings, payments, the team and when bookings open |
| `setup.ts` | setting up a new business |
| `website.ts` | the editor for a business's own website |
| `account.ts` | signing in, notifications, the assistant and connected apps |
| `shared.ts` | menus, loading, errors and other words used everywhere |

Each file exports one plain object for each screen, so that a page loads only the words it needs. A sentence that holds
a name, a price or a date is a small function. A link or bold text inside a sentence is written `[label](/path)` or
`**bold**` and drawn with `RichText` (`components/common/rich-text.tsx`). Tests use these objects instead of repeating
the words, so changing a sentence doesn't break a test.

When the website is built, `frontend/scripts/split-copy-loader.ts` turns each export into a small module of its own, so
a page doesn't load the words of other pages. For that to work, every top-level statement in these files declares one
name.

Emails are in `backend/src/main/kotlin/ie/bookanything/notifications/EmailTemplates.kt`. Error messages from the backend
and the mobile app's own words sit next to the code that shows them.

Text that only an AI agent reads (tool descriptions, prompts, `SKILL.md`) follows its own needs, not these rules.

## Rules

1. Say it the way you would to a customer at the counter. If a ten-year-old wouldn't follow it, rewrite it.
2. One idea in each sentence. Aim for 15 words, and never go over 25.
3. Say what happens and what to do next. Leave out how it works inside.
4. Say "you" for the reader and "we" for bookanything. Say who does what: "We'll email you", not "An email will be sent".
5. Use the everyday word, and use the same word for the same thing on every screen (see below).
6. Cut words that repeat what the screen already shows. If a line adds nothing, delete it.
7. No riddles, slogans that need working out, clever contrasts ("not just X, but Y") or strings of short fragments.
8. No dashes in the middle of a sentence. Use two sentences.
9. Keep it simple but grown-up. No baby talk, jokes in errors or exclamation marks.
10. Use capitals only for the first word and for names. Headings, labels and buttons have no full stop. Sentences do.
11. A button says what it does: "Cancel booking", not "Confirm" or "OK".
12. A link makes sense when it is read alone. Never "click here".
13. Never drop a fact that the reader needs to decide: a price, a fee, a limit, a refund, or something that can't be undone.

## Errors

Say what went wrong, then how to fix it.

- An empty field gets an instruction: "Enter your name".
- A broken limit gets the limit: "Your name must be 80 letters or fewer".
- When it is our fault, say so and what to do: "We couldn't save that. Try again in a minute."
- Say whether anything happened, when money or a booking is involved: "You haven't been charged."
- Never "invalid", "required", "failed", "oops", "server", "request", "session" or a code.

## Words

| Don't write | Write |
|---|---|
| slot, availability | time, free times |
| resource | the business's own word, or "staff" and "rooms" |
| platform fee, commission | "We don't take a cut". Say near it that Stripe charges a card fee |
| at the venue | in person |
| merchant, provider | say what it means: "The money goes to your own Stripe account" |
| reschedule | move, or "change the time" |
| policy, policies | rules, or say the rule |
| release schedule | when bookings open |
| hold, held | "We're keeping this time for you until 14:20" |
| capacity | how many people can come |
| buffer | gap between bookings |
| configure, enable, disable | set up, turn on, turn off |
| authenticate, session expired | sign in, "You've been signed out" |
| connector, MCP, OAuth, API | "connect your AI app". Use "connector" only where the other app's own button says it |
| slug, URL | web address, link |
| revoke, erase, terminate | remove, delete, end |
| opt-in | "You choose whether to be listed" |
| workflow, seamless, effortless, powerful, streamline, unlock | nothing: delete it |
