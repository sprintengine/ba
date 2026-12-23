import { Car, CarFront, ListChecks, Plus, SquareParking, Timer, Wallet } from "lucide-react";
import { carWash as words } from "@/lib/copy/industries";
import type { IndustryContent } from "./types";

export const CAR_WASH: IndustryContent = {
  slug: "car-wash",
  templateKey: "car_wash",
  icon: Car,
  color: "#0369a1",
  who: words.who,
  templateLabel: words.template,
  business: {
    name: "Gleam Car Wash",
    slug: "gleam-car-wash",
    tagline: "Hand wash and valeting, two covered bays",
    logoUrl: "/logos/gleam-car-wash.webp",
  },
  vocabulary: {
    resource: "Bay",
    resources: "Bays",
    customer: "Customer",
    customers: "Customers",
    booking: "Booking",
  },
  meta: words.meta,
  hero: words.hero,
  services: [
    {
      name: "Exterior wash",
      description: "Snow foam pre-wash, hand wash, wheel clean and hand dry.",
      durationMinutes: 30,
      priceCents: 1500,
      paymentMode: "full",
    },
    {
      name: "Full valet",
      description: "Exterior hand wash plus a full interior clean, windows inside and out, and door shuts.",
      durationMinutes: 90,
      priceCents: 6000,
      paymentMode: "deposit",
      depositCents: 2000,
      options: [
        {
          name: "Small car",
          description: "Hatchbacks and city cars",
          durationMinutes: 90,
          priceCents: 6000,
        },
        {
          name: "Family car",
          description: "Saloons, estates, crossovers",
          durationMinutes: 120,
          priceCents: 7500,
        },
        {
          name: "SUV / Van",
          description: "Large SUVs, 7-seaters, vans",
          durationMinutes: 150,
          priceCents: 9500,
        },
      ],
      addons: [
        { name: "Wax", description: "Hand-applied carnauba wax", extraMinutes: 20, priceCents: 2000 },
        { name: "Interior shampoo", description: "Seats and carpets", extraMinutes: 45, priceCents: 3500 },
      ],
    },
  ],
  features: [
    { icon: CarFront, ...words.features.carSize },
    { icon: Plus, ...words.features.extras },
    { icon: SquareParking, ...words.features.bays },
    { icon: Wallet, ...words.features.deposit },
    { icon: ListChecks, ...words.features.registration },
    { icon: Timer, ...words.features.gap },
  ],
  preview: {
    serviceIndex: 1,
    serviceIndexes: [0, 1],
    resourceLabel: "Bay",
    resourceChoices: [],
    slots: ["08:30", "09:00", "10:30", "12:00", "13:30", "15:00"],
    questions: [
      {
        label: "Vehicle registration",
        kind: "text",
        placeholder: words.preview.questionPlaceholder,
        help: "So we can recognise your car when you arrive.",
      },
    ],
    paymentNote: words.preview.paymentNote,
  },
};
