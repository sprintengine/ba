import { Clock, CreditCard, DoorOpen, Gift, ListChecks, Music, Repeat } from "lucide-react";
import { musicLessons as words } from "@/lib/copy/industries";
import type { IndustryContent } from "./types";

export const MUSIC_LESSONS: IndustryContent = {
  slug: "music-lessons",
  templateKey: "music_lessons",
  icon: Music,
  color: "#7c3aed",
  who: words.who,
  templateLabel: words.template,
  business: {
    name: "Cadence Music Studio",
    slug: "cadence-music",
    tagline: "Piano, guitar, voice and more",
    logoUrl: "/logos/cadence-music.webp",
  },
  vocabulary: {
    resource: "Teacher",
    resources: "Teachers",
    customer: "Student",
    customers: "Students",
    booking: "Lesson",
  },
  meta: words.meta,
  hero: words.hero,
  services: [
    {
      name: "Trial lesson",
      description: "A free taster lesson. Meet your teacher, try the instrument and talk about your goals.",
      durationMinutes: 30,
      priceCents: 0,
      paymentMode: "free",
      restriction: "New students only",
    },
    {
      name: "Lesson",
      description: "A one-to-one lesson tailored to your level, from first notes to exam preparation.",
      durationMinutes: 30,
      priceCents: 2500,
      paymentMode: "full",
      options: [
        { name: "30 minutes", durationMinutes: 30, priceCents: 2500 },
        { name: "45 minutes", durationMinutes: 45, priceCents: 3500 },
        { name: "60 minutes", durationMinutes: 60, priceCents: 4500 },
      ],
    },
  ],
  features: [
    { icon: Gift, ...words.features.trial },
    { icon: Clock, ...words.features.lengths },
    { icon: ListChecks, ...words.features.questions },
    { icon: DoorOpen, ...words.features.room },
    { icon: CreditCard, ...words.features.paid },
    { icon: Repeat, ...words.features.weekly, comingSoon: true },
  ],
  preview: {
    groups: [
      { label: "New student", hint: words.preview.newStudentHint },
      { label: "Existing student", hint: words.preview.existingStudentHint },
    ],
    serviceIndex: 0,
    serviceIndexes: [0, 1],
    resourceLabel: "Teacher",
    resourceChoices: ["Any teacher", "Jordan Casey", "Taylor Quinn"],
    slots: ["15:00", "15:45", "16:30", "17:15", "18:00", "19:30"],
    questions: [
      {
        label: "Instrument",
        kind: "select",
        options: ["Piano", "Guitar", "Violin", "Voice", "Drums", "Other"],
      },
      {
        label: "Level",
        kind: "select",
        options: ["Complete beginner", "Beginner", "Intermediate", "Advanced"],
      },
    ],
    paymentNote: words.preview.paymentNote,
  },
};
