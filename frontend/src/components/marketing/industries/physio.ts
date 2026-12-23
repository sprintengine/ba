import { Activity, Bell, CreditCard, Layers, Lock, Timer, UserRound } from "lucide-react";
import { physio as words } from "@/lib/copy/industries";
import type { IndustryContent } from "./types";

export const PHYSIO: IndustryContent = {
  slug: "physio",
  templateKey: "physio",
  icon: Activity,
  color: "#0f766e",
  who: words.who,
  templateLabel: words.template,
  business: {
    name: "Lumen Physiotherapy",
    slug: "lumen-physio",
    tagline: "Sports injuries, back pain and rehab",
    logoUrl: "/logos/lumen-physio-teal.webp",
  },
  vocabulary: {
    resource: "Therapist",
    resources: "Therapists",
    customer: "Client",
    customers: "Clients",
    booking: "Appointment",
  },
  meta: words.meta,
  hero: words.hero,
  services: [
    {
      name: "Initial assessment",
      description: "A full assessment of your injury or pain, a clear diagnosis and a treatment plan.",
      durationMinutes: 60,
      priceCents: 7000,
      paymentMode: "full",
    },
    {
      name: "Follow-up treatment",
      description: "Hands-on treatment and exercise progression for existing clients.",
      durationMinutes: 45,
      priceCents: 6000,
      paymentMode: "full",
    },
    {
      name: "Sports massage",
      description: "Deep tissue sports massage to aid recovery and reduce muscle tension.",
      durationMinutes: 30,
      priceCents: 4000,
      paymentMode: "full",
      options: [
        { name: "30 minutes", durationMinutes: 30, priceCents: 4000 },
        { name: "60 minutes", durationMinutes: 60, priceCents: 6500 },
      ],
    },
  ],
  features: [
    { icon: Layers, ...words.features.room },
    { icon: UserRound, ...words.features.choice },
    { icon: CreditCard, ...words.features.paid },
    { icon: Lock, ...words.features.privateQuestions },
    { icon: Timer, ...words.features.gap },
    { icon: Bell, ...words.features.noShows },
  ],
  preview: {
    serviceIndex: 0,
    serviceIndexes: [0, 1, 2],
    resourceLabel: "Therapist",
    resourceChoices: ["Any therapist", "Sam Rivers", "Robin Ashby"],
    slots: ["09:00", "10:30", "11:30", "14:00", "15:30", "16:30"],
    questions: [
      {
        label: "What would you like help with?",
        kind: "textarea",
        placeholder: words.preview.questionPlaceholder,
        help: "Only the clinic's team can see this.",
        sensitive: true,
      },
    ],
    paymentNote: words.preview.paymentNote,
  },
};
