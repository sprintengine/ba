import type { Metadata } from "next";
import { Suspense } from "react";
import { myBookings } from "@/lib/copy/booking";
import { MyBookingsPage } from "@/components/booking/my-bookings";

export const metadata: Metadata = { title: myBookings.title, robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <MyBookingsPage />
    </Suspense>
  );
}
