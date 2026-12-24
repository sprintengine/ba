import type { Metadata } from "next";
import { Faq, FaqAnswer, type FaqItem } from "@/components/marketing/faq";
import { PrismContainer } from "@/components/marketing/landing/heading";
import { AiSection } from "@/components/marketing/landing/homepage/ai";
import { ClosingSection } from "@/components/marketing/landing/homepage/closing";
import { FirstAfternoonSection } from "@/components/marketing/landing/homepage/first-afternoon";
import { Hero } from "@/components/marketing/landing/homepage/hero";
import { MoneySection } from "@/components/marketing/landing/homepage/money";
import { ProofSection } from "@/components/marketing/landing/homepage/proof";
import { IndustriesSection } from "@/components/marketing/landing/industries";
import { PricingTeaser } from "@/components/marketing/landing/pricing-teaser";
import { STRIPE_EEA_CARD_FEE, STRIPE_PRICING_URL } from "@/components/marketing/claims";
import { FREE_BOOKINGS } from "@/components/marketing/plans";
import { RichText } from "@/components/common/rich-text";
import { homeFaq, homeMeta } from "@/lib/copy/marketing";

export const metadata: Metadata = {
  title: { absolute: homeMeta.title },
  description: homeMeta.description(FREE_BOOKINGS),
  alternates: { canonical: "/" },
};

const { cut, pay, account, payForAi, customerAi, contract } = homeFaq;

const FAQ: FaqItem[] = [
  {
    question: cut.question,
    answer: (
      <FaqAnswer
        text={cut.answer(STRIPE_EEA_CARD_FEE)}
        link={{ label: cut.link, href: STRIPE_PRICING_URL }}
      />
    ),
  },
  ...[pay, account, payForAi, customerAi, contract].map(({ question, answer }) => ({
    question,
    answer: <FaqAnswer text={answer} />,
  })),
];

export default function LandingPage() {
  return (
    <>
      <Hero />
      <AiSection />
      <FirstAfternoonSection />
      <IndustriesSection />
      <MoneySection />
      <ProofSection />
      <PricingTeaser />
      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 pb-20 sm:pb-28">
        <PrismContainer className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <p className="mb-3 text-[0.9375rem] font-semibold text-muted-foreground">{homeFaq.label}</p>
            <h2
              id="faq-title"
              className="text-[clamp(2rem,3.4vw,3rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance"
            >
              {homeFaq.title}
            </h2>
            <p className="mt-4 text-base leading-[1.6] text-muted-foreground">
              <RichText
                text={homeFaq.contact}
                linkClassName="font-medium text-foreground underline underline-offset-4 hover:decoration-2"
              />
            </p>
          </div>
          <Faq items={FAQ} />
        </PrismContainer>
      </section>
      <ClosingSection />
    </>
  );
}
