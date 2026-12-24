import { describe, expect, it } from "vitest";
import { bookingErrors } from "@/lib/copy/booking";
import { ApiError } from "@/lib/api/client";
import { bookingErrorAlert, classifyBookingError, isSlotUnavailable, mapBookingFieldErrors } from "./errors";

describe("booking errors", () => {
  it("classifies booking errors", () => {
    expect(classifyBookingError(new ApiError(409, "SLOT_UNAVAILABLE", "taken"))).toBe("slot_taken");
    expect(classifyBookingError(new ApiError(409, "CONFLICT", "taken"))).toBe("slot_taken");
    expect(classifyBookingError(new ApiError(409, "PLAN_LIMIT_REACHED", "limit"))).toBe("plan_limit");
    expect(classifyBookingError(new ApiError(429, "RATE_LIMITED", "slow"))).toBe("rate_limited");
    expect(classifyBookingError(new ApiError(409, "PAYMENTS_NOT_CONFIGURED", "no"))).toBe("payments");
    expect(classifyBookingError(new ApiError(422, "POLICY_VIOLATION", "no"))).toBe("policy");
    expect(classifyBookingError(new ApiError(400, "INVALID_REQUEST", "bad", { "customer.email": "x" }))).toBe(
      "fields",
    );
    expect(classifyBookingError(new ApiError(400, "INVALID_REQUEST", "bad"))).toBe("other");
    expect(classifyBookingError(new ApiError(0, "NETWORK_ERROR", "down"))).toBe("unavailable");
    expect(classifyBookingError(new Error("boom"))).toBe("other");
    expect(classifyBookingError(null)).toBe("other");
  });

  it("maps API field paths onto the details form", () => {
    expect(
      mapBookingFieldErrors({
        "customer.name": "Name",
        "customer.email": "Bad",
        "customer.phone": "Phone",
        customerNotes: "Notes",
        "answers.q1": "Required",
        optionId: "Choose an option",
        constructor: "odd",
      }),
    ).toEqual({
      form: { name: "Name", email: "Bad", phone: "Phone", notes: "Notes", "answers.q1": "Required" },
      other: { optionId: "Choose an option", constructor: "odd" },
    });
  });

  it("recognises a taken slot", () => {
    expect(isSlotUnavailable(new ApiError(409, "SLOT_UNAVAILABLE", "taken"))).toBe(true);
    expect(isSlotUnavailable(new ApiError(409, "CONFLICT", "taken"))).toBe(false);
    expect(isSlotUnavailable(new Error("SLOT_UNAVAILABLE"))).toBe(false);
  });
});

describe("bookingErrorAlert", () => {
  const { noPayments } = bookingErrors;
  const ctx = { businessName: "Lumen", contact: "+353 1 555 0101", bookingsNoun: "appointments" };

  it("points to the business when it can't take the booking online", () => {
    expect(bookingErrorAlert(new ApiError(409, "PLAN_LIMIT_REACHED", "limit"), ctx)).toEqual({
      tone: "danger",
      title: bookingErrors.full.title("Lumen", "appointments"),
      body: bookingErrors.full.bodyContact("+353 1 555 0101"),
    });
    expect(
      bookingErrorAlert(new ApiError(409, "PLAN_LIMIT_REACHED", "limit"), { ...ctx, contact: "" }).body,
    ).toBe(bookingErrors.full.body);
    expect(bookingErrorAlert(new ApiError(409, "PAYMENTS_NOT_CONFIGURED", "no"), ctx).body).toBe(
      `${noPayments.body("Lumen")} ${noPayments.contactWith("+353 1 555 0101")}`,
    );
    expect(
      bookingErrorAlert(new ApiError(409, "PAYMENTS_NOT_CONFIGURED", "no"), { ...ctx, contact: "" }).body,
    ).toBe(`${noPayments.body("Lumen")} ${noPayments.contact}`);
  });

  it("points to paying at the venue when online payment isn't available and the customer may choose it", () => {
    expect(
      bookingErrorAlert(new ApiError(409, "PAYMENTS_NOT_CONFIGURED", "no"), {
        ...ctx,
        payAtVenueOffered: true,
      }).body,
    ).toBe(`${noPayments.body("Lumen")} ${noPayments.payInPerson}`);
  });

  it("says the price changed, with the server's new price, and that nothing was booked", () => {
    const changed = new ApiError(
      409,
      "PRICE_CHANGED",
      "The price for this time has changed to €30. Check it and book again.",
    );
    expect(classifyBookingError(changed)).toBe("price_changed");
    expect(isSlotUnavailable(changed)).toBe(false);
    expect(bookingErrorAlert(changed, ctx)).toEqual({
      tone: "warning",
      title: bookingErrors.priceChanged.title,
      body: `The price for this time has changed to €30. Check it and book again. ${bookingErrors.priceChanged.nothingBooked}`,
    });
  });

  it("asks to wait or retry for transient problems", () => {
    expect(bookingErrorAlert(new ApiError(429, "RATE_LIMITED", "slow"), ctx)).toMatchObject({
      tone: "warning",
      title: bookingErrors.tooMany.title,
    });
    expect(bookingErrorAlert(new ApiError(0, "NETWORK_ERROR", "down"), ctx)).toMatchObject({
      tone: "warning",
      title: bookingErrors.offline.title,
    });
  });

  it("shows a field error from an earlier step, else the server's message", () => {
    const fields = new ApiError(400, "INVALID_REQUEST", "Invalid.", { optionId: "Choose an option" });
    expect(bookingErrorAlert(fields, ctx)).toEqual({
      tone: "danger",
      title: bookingErrors.checkChoices,
      body: "Choose an option",
    });
    expect(bookingErrorAlert(new ApiError(422, "POLICY_VIOLATION", "Too late to book."), ctx)).toEqual({
      tone: "danger",
      title: bookingErrors.other,
      body: "Too late to book.",
    });
  });
});
