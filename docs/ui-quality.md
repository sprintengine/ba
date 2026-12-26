# UI quality

Every screen and every shared component has a score out of 100. The target is 85. The scores are in
[ui-scores.md](ui-scores.md), one column for each round, so that a change for the worse shows.

## One design system

The website has one design system: the components in `frontend/src/components/ui`, the colours, type and spacing in
`frontend/src/app/globals.css`, and a gallery of all of it at `/dev/ui`. Its rules are in
[frontend/README.md](../frontend/README.md). Use a component from there before you make one. If the same thing is
drawn in a second place, move it there, add it to the gallery (`src/app/dev/ui/_kitchen-sink`) with a
`data-component`, and add its name to `frontend/tests/ui-audit/components.ts`.

The mobile app is a separate native app with its own components in `mobile/src/ui`. The audit doesn't open it.

## The audit

`npm run ui:audit` (in `frontend`) opens every screen and component on a desktop and a phone, in light and dark. For
each it saves a screenshot and measures what can be measured. It needs the test stack:

```bash
scripts/e2e-stack.sh up
cd frontend
npm run ui:audit                                    # everything, about five minutes
npm run ui:audit -- --project=phone-light -g today  # one screen in one view
```

The results are in `frontend/ui-audit`, which git ignores: `shots/` has the screenshots and `results/` the
measurements. The screens are listed in `tests/ui-audit/screens.ts`. Add a new page there. `fixtures.ts` makes the
bookings and requests that some screens need.

| Variable | What it does |
|---|---|
| `UI_AUDIT_OUT` | another folder for the results |
| `UI_AUDIT_WORKERS` | how many screens to open at once (3) |
| `CHROMIUM_PATH` | a Chromium that is already installed |

Not covered: the website builder, which is off by default (`SITES_ENABLED`), and pages that need a real Stripe or Clerk
account.

## The marks

| Mark | Weight | Asks | Comes from |
|---|--:|---|---|
| purpose | 20 | Can someone tell at once what this is for and what to do next? | judgement |
| layout | 15 | Does the most important thing stand out, and is the rest in order? | judgement |
| consistency | 15 | Does it look and work like the rest, with the shared components? | judgement |
| accessibility | 12 | Does it work with a screen reader, a keyboard and poor eyesight? | axe, and one main heading |
| words | 10 | Are the words plain, true and enough ([writing.md](writing.md))? | judgement |
| feedback | 10 | Does it say what is happening, what went wrong and what is chosen? | judgement |
| polish | 10 | Are alignment, spacing and wrapping right on every size? | judgement |
| fit | 8 | Is anything too wide, too small to press or read, or cut short? | measured |

A measured mark is the worst of the four views. A judged mark is given by a person or an AI that looks at the
screenshots, so it is an opinion: compare rounds, not single points. The score is the weighted average, but never more
than 6 above the lowest mark, because one bad flaw spoils a good screen.

As a guide: 90 is as good as the best products, 85 is good with nothing to fix soon, 80 has a flaw that people notice,
and below 75 something is wrong.

## A new round

1. Run the whole audit.
2. Copy the last file in `frontend/tests/ui-audit/scores` to the next number, such as `3-spring.json`.
3. Look at the screenshots. Change the marks and notes that are no longer right. Give a new item its marks.
4. Run `npm run ui:score -- 3-spring`. It takes in the measurements and writes [ui-scores.md](ui-scores.md).
5. Fix what is under 80 first, then what is under 85. Run the audit again for those and repeat from step 3.
