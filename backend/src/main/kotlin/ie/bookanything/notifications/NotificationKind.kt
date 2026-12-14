package ie.bookanything.notifications

/** The notification job kinds (`kind` in a [Notify] job's payload). */
object NotificationKind {
    const val BOOKING_CONFIRMED = "booking_confirmed"
    const val BOOKING_PENDING_APPROVAL = "booking_pending_approval"
    const val BOOKING_APPROVED = "booking_approved"
    const val BOOKING_DECLINED = "booking_declined"
    const val BOOKING_CANCELLED = "booking_cancelled"
    const val BOOKING_RESCHEDULED = "booking_rescheduled"
    const val BOOKING_REMINDER = "booking_reminder"
    const val PAYMENT_REFUNDED = "payment_refunded"

    /** A refund the customer was promised failed for good: the business will arrange it. */
    const val PAYMENT_REFUND_FAILED = "payment_refund_failed"

    /** Payment link for a held booking created by the business (collect online). */
    const val PAYMENT_REQUESTED = "payment_requested"
    const val TEAM_INVITATION = "team_invitation"
    const val NEW_BOOKING_FOR_BUSINESS = "new_booking_for_business"

    /** To the owners: 80% of this month's cap for texts is used (docs/specs/sms.md S11). */
    const val SMS_CAP_WARNING = "sms_cap_warning"

    /** To the owners: the cap for texts is reached, and no more go out this month (S10, S11). */
    const val SMS_CAP_REACHED = "sms_cap_reached"

    /** To the owners: a payment for texts failed, and texts stop until the card is fixed (S12). */
    const val SMS_PAYMENT_FAILED = "sms_payment_failed"

    /** The emails about a business's texts, which go to its owners. */
    val SMS = setOf(SMS_CAP_WARNING, SMS_CAP_REACHED, SMS_PAYMENT_FAILED)
}
