import { Banknote, Clock, Lock, ShieldCheck, Stethoscope, Users } from "lucide-react";
import { gpPractice as words } from "@/lib/copy/industries";
import type { IndustryContent } from "./types";

export const GP_PRACTICE: IndustryContent = {
  slug: "gp-practice",
  templateKey: "gp_practice",
  icon: Stethoscope,
  color: "#15803d",
  who: words.who,
  templateLabel: words.template,
  business: {
    name: "Meadowbrook Family Practice",
    slug: "meadowbrook-practice",
    tagline: "Family GP practice and nurse clinic",
    logoUrl: "/logos/meadowbrook-practice.webp",
  },
  vocabulary: {
    resource: "Clinician",
    resources: "Clinicians",
    customer: "Patient",
    customers: "Patients",
    booking: "Appointment",
  },
  meta: words.meta,
  hero: words.hero,
  services: [
    {
      name: "GP consultation",
      description: "A standard consultation with a GP for a single issue.",
      durationMinutes: 15,
      priceCents: 6000,
      paymentMode: "at_venue",
    },
    {
      name: "Nurse appointment",
      description: "Vaccinations, dressings, blood pressure checks and general nurse care.",
      durationMinutes: 15,
      priceCents: 3000,
      paymentMode: "at_venue",
    },
    {
      name: "Blood test",
      description: "Blood sample taken by the practice nurse.",
      durationMinutes: 10,
      priceCents: 2500,
      paymentMode: "at_venue",
    },
    {
      name: "Smear test",
      description: "Cervical screening with the practice nurse. Free for eligible patients.",
      durationMinutes: 20,
      priceCents: 0,
      paymentMode: "at_venue",
    },
  ],
  features: [
    { icon: Users, ...words.features.groups },
    { icon: Banknote, ...words.features.pay },
    { icon: Lock, ...words.features.reason },
    { icon: Stethoscope, ...words.features.doctorsAndNurse },
    { icon: Clock, ...words.features.short },
    { icon: ShieldCheck, ...words.features.staff },
  ],
  preview: {
    groups: [
      { label: "Private patient", hint: words.preview.privateHint },
      { label: "GMS / medical card", hint: words.preview.medicalCardHint },
    ],
    serviceIndex: 0,
    serviceIndexes: [0, 1, 2],
    resourceLabel: "Doctor",
    resourceChoices: ["Any doctor", "Dr Alex Morgan", "Dr Casey Lane"],
    slots: ["09:15", "09:45", "10:30", "11:00", "14:15", "16:45"],
    questions: [
      {
        label: "Reason for visit",
        kind: "textarea",
        placeholder: words.preview.questionPlaceholder,
        help: "Only practice staff can see this.",
        sensitive: true,
        optional: true,
      },
    ],
    paymentNote: words.preview.paymentNote,
  },
};
