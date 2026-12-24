import { OG_SIZE, renderOgCard } from "@/components/marketing/og-card";
import { FREE_BOOKINGS } from "@/components/marketing/plans";
import { shareImage } from "@/lib/copy/marketing";

export const alt = shareImage.alt(FREE_BOOKINGS);
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderOgCard({
    title: shareImage.title,
    subtitle: shareImage.subtitle(FREE_BOOKINGS),
    chips: shareImage.chips,
  });
}
