# Legal and tax

Status: draft, waiting for the owner's approval.

This spec lists the legal and tax work that has to be done before businesses
pay us. Most of it is drafting and checking, not code. Where a rule needs a
lawyer or an accountant, it says so.

## Rules

### The data processing agreement

**L1.** We publish a data processing agreement before launch. Every business
that uses bookanything needs one under GDPR, because we process its customers'
personal data on its behalf.

**L2.** The agreement covers what data we process and why, how long we keep
it, our list of sub-processors (L4), how we report a breach, how a business
gets its data back or deleted, and the safeguards for any data that leaves the
EEA.

**L3.** A lawyer who works with Irish data protection law checks the agreement
before it is published. The terms then link to it, in place of today's "to be
published".

### Sub-processors

**L4.** The privacy page lists every service that handles personal data in
production, with what it does and where it processes data. The list is
checked against the production setup at launch: Stripe, Clerk, Resend,
Twilio, Cloudflare, Neon, Sentry, Grafana, Expo and Anthropic, and any service
that is added.

**L5.** A service that processes data outside the EEA is listed with the
safeguard that we rely on, such as the EU's standard contractual clauses or
the EU and US data privacy framework.

**L6.** When a sub-processor is added, businesses are told before it starts,
as the agreement will promise.

### VAT

**L7.** Prices on the site are shown without VAT. VAT is added at plan
checkout and on each invoice, including the invoices for texts and extra
bookings.

**L8.** Stripe Tax works out the VAT for plan checkouts and invoices. An Irish
business pays Irish VAT. A business elsewhere in the EU that gives a valid VAT
number pays no VAT, under the reverse charge, and its invoice says so.

**L9.** An accountant confirms when we must register for VAT in Ireland and
whether to register before reaching the threshold. Stripe Tax is switched on
for live mode only after we are registered.

### The terms

**L10.** The terms match pricing.md and sms.md: the plan names, the prices,
the soft limit on paid plans, extra bookings, the charge for texts and the
beta offer.

**L11.** The terms say that we charge no fee on payments, and that the
payment processor charges its own fees (website.md W5). They already say most
of this.

## How it is checked

These rules are mostly checked by people, not tests:

- the lawyer's sign-off on the agreement (L3);
- a comparison of the privacy page's list with the production environment
  file and the Cloudflare account (L4);
- one sandbox plan checkout for an Irish business and one for a business with
  an EU VAT number, each with the right VAT (L8).
