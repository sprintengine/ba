# Launch checklist

Status: draft, waiting for the owner's approval.

This spec lists the steps between today, when nothing is live, and the first
real business taking a real booking. The detail of each step lives in
[`../deployment.md`](../deployment.md) and [`../releases.md`](../releases.md).
This spec says the order, who does each step, and how each one is checked.

Steps marked **owner** need the owner, because they need an account, a
payment, an identity check or a legal decision. The others can be done by an
agent once the accounts exist.

## Before launch

### Accounts and hosting

**N1. Cloudflare (owner, then agent).** The owner creates the account and adds
the domain. The agent then sets up DNS, TLS, the Workers site, the R2 buckets
and the tunnel, from deployment.md section 2.1.
*Checked by:* the website loads on its own domain over TLS.

**N2. The server and the database (owner, then agent).** The owner creates the
VM account and the Postgres account in Frankfurt. The agent bootstraps the VM,
creates the database with its app role and the longest restore window, and
fills in `backend.env`, from deployment.md sections 2.2, 2.3 and 3.
*Checked by:* the API answers its health check through the tunnel.

**N3. Clerk (owner, then agent).** The owner creates the production instance.
The agent sets the session-token claims, the webhook and the two keys in
GitHub, from releases.md "One-time setup".
*Checked by:* a new person can sign up, create a business and sign in again.

**N4. Email (owner, then agent).** The owner verifies the sending domain in
Resend and moves to the paid plan. The free plan allows only 100 emails a day,
which one busy day could use up. The agent sets `RESEND_API_KEY`.
*Checked by:* a booking confirmation arrives from the real domain and is not
marked as spam.

**N5. Twilio (owner, then agent).** Only needed once sms.md is built. The owner
creates the account. The agent sets the sender name and the three settings.
*Checked by:* a test reminder arrives from "bookanything".

### Stripe live mode

**N6. Activate the account (owner).** Business details, bank account and the
identity check.

**N7. The Connect platform profile (owner).** Stripe reviews it before
connected accounts can take live payments.

**N8. Live keys, webhooks and prices (agent, with the owner's approval).** The
platform webhook, the Connect webhook, the prices from pricing.md, the
extra-bookings and texts meters, and the beta coupon. The live secret key is
handed over by the owner and never printed.
*Checked by:* one real booking paid with a real card on a real connected
account, then refunded.

### Safety nets

**N9. Backups (agent).** Set the backup secrets, and watch one nightly run
pass its restore check (deployment.md section 4).
*Checked by:* a green nightly backup run with its restore check.

**N10. Staging and a load test (agent).** Set up staging the same way as
production, then run the k6 ramp profile against it. Nobody has measured yet
how much one server can handle.
*Checked by:* the result is written into deployment.md, with the point at
which the server slowed down.

**N11. The production monitor (agent).** Set `PRODUCTION_APP_URL` and
`PRODUCTION_API_URL` in GitHub, which switches on the monitor that runs every
two hours.
*Checked by:* the monitor runs and passes.

### Content

**N12. The specs are built.** pricing.md, sms.md and website.md are built and
merged, so that the site's claims are true on launch day.

**N13. The legal work is done (owner).** legal.md's data processing agreement
is published, and VAT is decided.

## Launch day

**N14.** Release to production with the release train, by promote, after
staging has run the same release.

**N15.** The owner makes one real booking at a real business, pays for it,
cancels it and gets the refund. The owner also upgrades a real business to a
paid plan with the beta coupon.

## After launch

These are not blockers, but they come soon after:

- error tracking, alerts, an uptime check and the firewall's rate limit, from
  deployment.md and observability.md;
- a 3-day simulation run on the desktop, to catch bugs that only show up over
  days, such as reminders and the turn of the month;
- moving the nightly restore check off GitHub's runner before the database
  reaches about 10 GB, because the runner has only 14 GB of disk.
