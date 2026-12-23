import type { Metadata } from "next";
import { Layers, Percent, RotateCcw, Users } from "lucide-react";
import { STRIPE_EEA_CARD_FEE, STRIPE_PRICING_URL } from "@/components/marketing/claims";
import { CtaBand } from "@/components/marketing/cta-band";
import { Faq, FaqAnswer, type FaqItem } from "@/components/marketing/faq";
import { BetaOffer } from "@/components/marketing/pricing/beta-offer";
import { PlanCards, PlanNotes } from "@/components/marketing/pricing/plan-cards";
import { PlanComparison } from "@/components/marketing/pricing/plan-comparison";
import { WorkedExample } from "@/components/marketing/pricing/worked-example";
import { EXTRA_BOOKINGS, FREE_BOOKINGS, NEXT_PRICE, PLANS, type Plan } from "@/components/marketing/plans";
import { RichText } from "@/components/common/rich-text";
import { pricing, pricingFaq, pricingMeta } from "@/lib/copy/marketing";
import { Container, FeatureIcon, Section, SectionHeader } from "@/components/marketing/section";

const [FREE, GROWING, BUSY] = PLANS as [Plan, Plan, Plan];

const named = (plan: Plan) => pricingMeta.plan(plan.name, `€${plan.price}`, plan.summary);

export const metadata: Metadata = {
  title: pricingMeta.title,
  description: pricingMeta.description(FREE.summary, named(GROWING), named(BUSY)),
  alternates: { canonical: "/pricing" },
};

const PROMISES = [
  { icon: Users, ...pricing.promises.staff },
  { icon: Layers, ...pricing.promises.services },
  { icon: Percent, ...pricing.promises.cut },
  { icon: RotateCcw, ...pricing.promises.cancel },
];

const q = pricingFaq;
const plain = ({ question, answer }: { question: string; answer: string[] }): FaqItem => ({
  question,
  answer: <FaqAnswer text={answer} />,
});

const FAQ: FaqItem[] = [
  plain(q.payments),
  {
    question: q.cut.question,
    answer: (
      <FaqAnswer
        text={q.cut.answer(STRIPE_EEA_CARD_FEE)}
        link={{ label: q.cut.link, href: STRIPE_PRICING_URL }}
      />
    ),
  },
  plain(q.refunds),
  plain(q.staff),
  { question: q.overLimit.question, answer: <FaqAnswer text={q.overLimit.answer(EXTRA_BOOKINGS)} /> },
  plain(q.ownSite),
  plain(q.ai),
  plain(q.data),
  plain(q.cancel),
  plain(q.finalPrices),
];

export default function PricingPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute top-[-22rem] left-1/2 size-[48rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,var(--color-iris-200)_0%,transparent_60%)] opacity-40 blur-3xl dark:opacity-15"
        />
        <Container className="relative pt-16 pb-14 sm:pt-24 sm:pb-16">
          <SectionHeader
            as="h1"
            align="center"
            eyebrow={pricing.label}
            title={
              <>
                {pricing.title(FREE_BOOKINGS)}
                <br />
                {pricing.titleEnd(NEXT_PRICE)}
              </>
            }
            description={pricing.body}
            className="animate-rise"
          />
        </Container>
      </section>

      <Container>
        <PlanCards />
        <BetaOffer className="mt-6" />
        <div className="mt-6">
          <PlanNotes />
        </div>
        <p className="mt-3 text-center text-xs text-subtle-foreground">{pricing.vat}</p>

        <ul className="mt-14 grid gap-4 md:grid-cols-2">
          {pricing.starters.map((s) => (
            <li key={s.title} className="rounded-2xl bg-surface-sunken p-6 sm:p-7">
              <h2 className="font-semibold tracking-tight">{s.title}</h2>
              <p className="mt-1 text-sm leading-normal text-muted-foreground">{s.body(FREE_BOOKINGS)}</p>
            </li>
          ))}
        </ul>

        <ul className="mt-14 grid gap-8 border-y border-border-subtle py-10 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <FeatureIcon>
                <Icon />
              </FeatureIcon>
              <div>
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>

      <Section aria-labelledby="example-title">
        <SectionHeader
          id="example-title"
          eyebrow={pricing.example.label}
          title={pricing.example.title}
          description={pricing.example.body}
        />
        <div className="mt-12">
          <WorkedExample />
        </div>
      </Section>

      <Section aria-labelledby="compare-title" className="pt-0 sm:pt-0">
        <SectionHeader id="compare-title" eyebrow={pricing.compare.label} title={pricing.compare.title} />
        <div className="mt-10">
          <PlanComparison />
        </div>
      </Section>

      <Section id="faq" aria-labelledby="faq-title" className="border-t border-border-subtle">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <SectionHeader
            id="faq-title"
            eyebrow={pricingFaq.label}
            title={pricingFaq.title}
            description={
              <RichText
                text={pricingFaq.contact}
                linkClassName="font-medium text-foreground underline underline-offset-4 hover:decoration-2"
              />
            }
          />
          <Faq items={FAQ} />
        </div>
      </Section>

      <CtaBand
        variant="primary"
        title={pricing.end.title}
        description={pricing.end.body(FREE_BOOKINGS)}
        secondary={{ href: "/#features", label: pricing.end.secondary }}
      />
    </>
  );
}
