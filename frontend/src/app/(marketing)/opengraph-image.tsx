import { OG_SIZE, renderOgCard } from "@/components/marketing/og-card";

export const alt =
  "bookanything: online booking for appointment businesses. Free for 100 bookings a month. 0% platform fee (Stripe's card fees apply).";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderOgCard({
    title: "Let your clients book themselves in.",
    subtitle: "Free for 100 bookings a month. 0% platform fee (Stripe's card fees apply).",
    chips: ["Physios", "Car washes", "Music teachers", "GP practices"],
  });
}
