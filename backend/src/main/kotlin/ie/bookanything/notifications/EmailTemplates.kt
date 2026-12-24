package ie.bookanything.notifications

import ie.bookanything.payments.CancelActor
/** Business branding and contact details shown in every email. */
data class EmailBrand(
    val businessName: String,
    val primaryColor: String,
    val logoUrl: String? = null,
    val contactEmail: String? = null,
    val contactPhone: String? = null,
    val address: String? = null,
    /** Public booking page, e.g. https://bookanything.ie/lumen-physio */
    val bookingPageUrl: String? = null,
) {
    /** "+353 1 555 0142 · hello@example.ie", or null without either. */
    val contactLine: String? get() = listOfNotNull(contactPhone, contactEmail).joinToString(" · ").ifEmpty { null }
}

/**
 * What the customer booked, already formatted for the business's locale and timezone.
 * Deliberately has no form answers: emails never contain them (sensitive or not).
 */
data class BookingFacts(
    val customerName: String,
    /** Lower-case vocabulary noun, e.g. "booking", "appointment", "lesson". */
    val bookingNoun: String,
    val serviceLabel: String,
    val whenText: String,
    val durationText: String,
    val withText: String? = null,
    val locationText: String? = null,
    val reference: String,
    val priceText: String? = null,
    /** e.g. "Paid online: €50.00" or "Pay in person: €30.00". */
    val paymentText: String? = null,
    val manageUrl: String? = null,
    /** e.g. "You can cancel or move it online up to 24 hours before the start." */
    val policyText: String? = null,
)

data class NewBookingFacts(
    val booking: BookingFacts,
    val customerEmail: String?,
    val customerPhone: String?,
    val statusText: String,
    val needsApproval: Boolean,
    val dashboardUrl: String,
)

/**
 * All transactional emails (docs/architecture.md section 8). Pure functions: the notification
 * worker fills in the facts from the database, the dev preview uses sample facts.
 *
 * Every message has a plain-text version ([text]) and an HTML one ([EmailHtml]).
 */
object EmailTemplates {
    const val BOOKING_CONFIRMED = NotificationKind.BOOKING_CONFIRMED
    const val PENDING_APPROVAL = NotificationKind.BOOKING_PENDING_APPROVAL
    const val APPROVED = NotificationKind.BOOKING_APPROVED
    const val DECLINED = NotificationKind.BOOKING_DECLINED
    const val CANCELLED = NotificationKind.BOOKING_CANCELLED
    const val RESCHEDULED = NotificationKind.BOOKING_RESCHEDULED
    const val REMINDER = NotificationKind.BOOKING_REMINDER
    const val PAYMENT_REFUNDED = NotificationKind.PAYMENT_REFUNDED
    const val PAYMENT_REQUESTED = NotificationKind.PAYMENT_REQUESTED
    const val REFUND_APOLOGY = "payment_refunded_apology"
    const val REFUND_FAILED = NotificationKind.PAYMENT_REFUND_FAILED
    const val TEAM_INVITATION = NotificationKind.TEAM_INVITATION
    const val NEW_BOOKING_FOR_BUSINESS = NotificationKind.NEW_BOOKING_FOR_BUSINESS
    const val SMS_CAP_WARNING = NotificationKind.SMS_CAP_WARNING
    const val SMS_CAP_REACHED = NotificationKind.SMS_CAP_REACHED
    const val SMS_PAYMENT_FAILED = NotificationKind.SMS_PAYMENT_FAILED

    /** One of a person's notifications (section 22), emailed because they asked for it by email. */
    const val NOTIFICATION = "notification"

    val ALL = listOf(
        BOOKING_CONFIRMED, PENDING_APPROVAL, APPROVED, DECLINED, CANCELLED, RESCHEDULED, REMINDER,
        PAYMENT_REQUESTED, PAYMENT_REFUNDED, REFUND_APOLOGY, REFUND_FAILED, TEAM_INVITATION, NEW_BOOKING_FOR_BUSINESS, NOTIFICATION,
        SMS_CAP_WARNING, SMS_CAP_REACHED, SMS_PAYMENT_FAILED,
    )

    /** bookanything's own look, for notifications that aren't from one business (they may be about several). */
    val PLATFORM_BRAND = EmailBrand(businessName = "bookanything", primaryColor = "#4f46e5")

    /**
     * A notification by email: its [title] and [body], [business] it is about (if any), a button to open it ([url]), and
     * where to change which notifications are emailed ([settingsUrl]).
     */
    fun notification(title: String, body: String?, business: String?, url: String, settingsUrl: String) = Content(
        template = NOTIFICATION,
        subject = title,
        preheader = body ?: title,
        headline = title,
        paragraphs = listOfNotNull(body, business?.let { "At $it." }),
        details = emptyList(),
        button = "Open in bookanything" to url,
        footerNote = "You got this email because of your notification settings on bookanything. Change them at $settingsUrl",
    )

    /** One rendered email before addressing. */
    data class Content(
        val template: String,
        val subject: String,
        val preheader: String,
        val headline: String,
        val paragraphs: List<String>,
        val details: List<Pair<String, String>>,
        val callout: String? = null,
        val button: Pair<String, String>? = null,
        val secondaryLink: Pair<String, String>? = null,
        val closing: List<String> = emptyList(),
        val footerNote: String,
    )

    private fun firstName(name: String) = name.trim().split(Regex("\\s+")).firstOrNull()?.takeIf { it.isNotEmpty() } ?: "there"

    private fun details(f: BookingFacts, includePayment: Boolean = true): List<Pair<String, String>> = buildList {
        add("What" to f.serviceLabel)
        add("When" to f.whenText)
        add("Duration" to f.durationText)
        f.withText?.let { add("With" to it) }
        f.locationText?.let { add("Where" to it) }
        if (includePayment) f.paymentText?.let { add("Payment" to it) }
        add("Reference" to f.reference)
    }

    private fun customerFooter(brand: EmailBrand, f: BookingFacts) =
        "You got this email because you made ${withArticle(f.bookingNoun)} with ${brand.businessName}."

    private fun manageButton(f: BookingFacts) = f.manageUrl?.let { "Manage ${f.bookingNoun}" to it }

    fun bookingConfirmed(brand: EmailBrand, f: BookingFacts) = Content(
        template = BOOKING_CONFIRMED,
        subject = "Confirmed: ${f.serviceLabel}, ${f.whenText}",
        preheader = "Your ${f.bookingNoun} with ${brand.businessName} is confirmed. Reference ${f.reference}.",
        headline = "You're booked in",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, your ${f.bookingNoun} with ${brand.businessName} is confirmed. Here are the details.",
        ),
        details = details(f),
        callout = f.policyText,
        button = manageButton(f),
        closing = listOf("Add it to your calendar. If it's more than a day away, we'll remind you the day before."),
        footerNote = customerFooter(brand, f),
    )

    fun pendingApproval(brand: EmailBrand, f: BookingFacts, paid: Boolean) = Content(
        template = PENDING_APPROVAL,
        subject = "Request received: ${f.serviceLabel}, ${f.whenText}",
        preheader = "${brand.businessName} will check your request and reply by email.",
        headline = "Request received",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, thanks for your request. ${brand.businessName} checks each ${f.bookingNoun} before " +
                "confirming it. We'll email you when they reply.",
            "We're keeping this time for you until then.",
        ),
        details = details(f),
        callout = if (paid) "If ${brand.businessName} can't accept this request, you'll get a full refund." else null,
        button = f.manageUrl?.let { "See request" to it },
        footerNote = customerFooter(brand, f),
    )

    fun approved(brand: EmailBrand, f: BookingFacts) = Content(
        template = APPROVED,
        subject = "Approved: ${f.serviceLabel}, ${f.whenText}",
        preheader = "Good news: ${brand.businessName} has confirmed your ${f.bookingNoun}.",
        headline = "Your ${f.bookingNoun} is confirmed",
        paragraphs = listOf("Hi ${firstName(f.customerName)}, good news. ${brand.businessName} has approved your request."),
        details = details(f),
        callout = f.policyText,
        button = manageButton(f),
        footerNote = customerFooter(brand, f),
    )

    /** What a customer is told when the refund they are due could not be made automatically: the business arranges it. */
    private fun refundFailedText(brand: EmailBrand) =
        "We couldn't send your refund to the card or account you paid with. ${brand.businessName} has been told " +
            "and will arrange your refund with you."

    /** What a customer is told when we can't tell whether their refund was made: the business looks into it. */
    private fun refundCheckingText(brand: EmailBrand) =
        "We're checking whether your refund went through. ${brand.businessName} has been told and will make sure you " +
            "get it."

    /**
     * [refundPending]: the refund waits for the payment provider; [refundFailed]: it couldn't be made (see
     * [refundFailedText]); [refundChecking]: we can't tell whether it was (see [refundCheckingText]).
     */
    fun declined(
        brand: EmailBrand, f: BookingFacts, reason: String?, refundText: String?, refundPending: Boolean = false,
        refundFailed: Boolean = false, refundChecking: Boolean = false,
    ) = Content(
        template = DECLINED,
        subject = "Update on your request with ${brand.businessName}",
        preheader = "${brand.businessName} couldn't accept your request for ${f.whenText}.",
        headline = "Your request wasn't accepted",
        paragraphs = buildList {
            add(
                "Hi ${firstName(f.customerName)}, sorry, ${brand.businessName} couldn't accept your request for ${f.serviceLabel} on " +
                    "${f.whenText}.",
            )
            reason?.let { add("Their note: “$it”") }
        },
        details = details(f, includePayment = false),
        callout = when {
            refundText != null ->
                "We've refunded $refundText to the card or account you paid with. It usually takes 5 to 10 working days to arrive."
            refundFailed -> refundFailedText(brand)
            refundChecking -> refundCheckingText(brand)
            refundPending -> "We're working on your refund. We'll email you when we've sent it."
            else -> null
        },
        button = brand.bookingPageUrl?.let { "Choose another time" to it },
        footerNote = customerFooter(brand, f),
    )

    fun cancelled(
        brand: EmailBrand, f: BookingFacts, cancelledBy: CancelActor?, reason: String?, refundText: String?, refundPending: Boolean,
        paidOnline: Boolean, refundFailed: Boolean = false, refundChecking: Boolean = false,
    ) = Content(
        template = CANCELLED,
        subject = "Cancelled: ${f.serviceLabel}, ${f.whenText}",
        preheader = "Your ${f.bookingNoun} with ${brand.businessName} on ${f.whenText} has been cancelled.",
        headline = "${f.bookingNoun.replaceFirstChar { it.uppercase() }} cancelled",
        paragraphs = buildList {
            add(
                when (cancelledBy) {
                    CancelActor.CUSTOMER ->
                        "Hi ${firstName(f.customerName)}, we've cancelled your ${f.bookingNoun} with ${brand.businessName}, as you asked."
                    else -> "Hi ${firstName(f.customerName)}, sorry, ${brand.businessName} had to cancel your ${f.bookingNoun}."
                },
            )
            reason?.let { add("Reason given: “$it”") }
        },
        details = details(f, includePayment = false),
        callout = when {
            refundText != null ->
                "We're refunding $refundText to the card or account you paid with. It usually takes 5 to " +
                    "10 working days to arrive."
            refundFailed -> refundFailedText(brand)
            refundChecking -> refundCheckingText(brand)
            refundPending -> "We're working on your refund. We'll email you when we've sent it."
            paidOnline -> "You won't get a refund for this cancellation."
            else -> null
        },
        button = brand.bookingPageUrl?.let { "Book again" to it },
        footerNote = customerFooter(brand, f),
    )

    fun rescheduled(brand: EmailBrand, f: BookingFacts, previousWhen: String?) = Content(
        template = RESCHEDULED,
        subject = "New time: ${f.serviceLabel}, ${f.whenText}",
        preheader = "Your ${f.bookingNoun} with ${brand.businessName} has moved to ${f.whenText}.",
        headline = "Your ${f.bookingNoun} has moved",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, your ${f.bookingNoun} with ${brand.businessName} is now on ${f.whenText}." +
                previousWhen?.let { " It was on $it." }.orEmpty(),
        ),
        details = details(f),
        callout = f.policyText,
        button = manageButton(f),
        footerNote = customerFooter(brand, f),
    )

    fun reminder(brand: EmailBrand, f: BookingFacts) = Content(
        template = REMINDER,
        subject = "Reminder: ${f.serviceLabel}, ${f.whenText}",
        preheader = "See you soon at ${brand.businessName}.",
        headline = "See you soon",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, this is a reminder about your ${f.bookingNoun} with ${brand.businessName}.",
        ),
        details = details(f),
        callout = f.policyText,
        button = manageButton(f),
        closing = listOf("If you can't come, please tell ${brand.businessName} so that someone else can have the time."),
        footerNote = customerFooter(brand, f),
    )

    /**
     * A booking made for the customer (e.g. by phone) that is held until they pay online.
     * [amountText] is what is due now; [holdUntilText] when the unpaid hold lapses.
     */
    fun paymentRequested(brand: EmailBrand, f: BookingFacts, amountText: String, holdUntilText: String, checkoutUrl: String) = Content(
        template = PAYMENT_REQUESTED,
        subject = "Payment needed to confirm: ${f.serviceLabel}, ${f.whenText}",
        preheader = "Pay $amountText by $holdUntilText to confirm your ${f.bookingNoun} with ${brand.businessName}.",
        headline = "Pay to confirm your ${f.bookingNoun}",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, ${brand.businessName} has made ${withArticle(f.bookingNoun)} for you. " +
                "Pay $amountText online to confirm it.",
        ),
        details = details(f),
        callout = "We're keeping this time for you until $holdUntilText. If you haven't paid by then, someone else can " +
            "book it. You won't be charged.",
        button = "Pay $amountText" to checkoutUrl,
        secondaryLink = f.manageUrl?.let { "See ${f.bookingNoun}" to it },
        footerNote = customerFooter(brand, f),
    )

    fun paymentRefunded(brand: EmailBrand, f: BookingFacts, refundText: String) = Content(
        template = PAYMENT_REFUNDED,
        subject = "Refund of $refundText from ${brand.businessName}",
        preheader = "${brand.businessName} has refunded $refundText.",
        headline = "You've been refunded",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, ${brand.businessName} has refunded $refundText for your ${f.bookingNoun} (${f.reference}).",
        ),
        details = details(f, includePayment = false),
        callout = "We've sent it to the card or account you paid with. It usually takes 5 to 10 working days to arrive.",
        button = f.manageUrl?.let { "See ${f.bookingNoun}" to it },
        footerNote = customerFooter(brand, f),
    )

    fun refundApology(brand: EmailBrand, f: BookingFacts, refundText: String) = Content(
        template = REFUND_APOLOGY,
        subject = "Sorry, that time isn't free any more: full refund from ${brand.businessName}",
        preheader = "Your payment came too late to keep the time, so we've refunded it in full.",
        headline = "Sorry, we couldn't keep that time",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, your payment for ${f.serviceLabel} on ${f.whenText} came after we had stopped " +
                "keeping the time for you. Someone else has booked it since.",
            "We've refunded the full $refundText, so this hasn't cost you anything. We're sorry about that.",
        ),
        details = details(f, includePayment = false),
        callout = "We've sent it to the card or account you paid with. It usually takes 5 to 10 working days to arrive.",
        button = brand.bookingPageUrl?.let { "Choose another time" to it },
        footerNote = customerFooter(brand, f),
    )

    /**
     * A refund of [refundText] the customer was due failed for good: the business will arrange it. [lateRelease]: it was
     * the refund of a payment that arrived after the time was released, so there is no booking to look at.
     */
    fun refundFailed(brand: EmailBrand, f: BookingFacts, refundText: String, lateRelease: Boolean = false, checking: Boolean = false) =
        if (checking) refundChecking(brand, f, refundText) else refundFailedContent(brand, f, refundText, lateRelease)

    /** We couldn't tell whether a refund of [refundText] was made: it is being checked, and the business sees to it. */
    private fun refundChecking(brand: EmailBrand, f: BookingFacts, refundText: String) = Content(
        template = REFUND_FAILED,
        subject = "About your refund from ${brand.businessName}",
        preheader = "We're checking your refund of $refundText. ${brand.businessName} will make sure you get it.",
        headline = "We're checking your refund",
        paragraphs = listOf(
            "Hi ${firstName(f.customerName)}, we don't know yet if your refund of $refundText for your ${f.bookingNoun} " +
                "(${f.reference}) went through.",
            refundCheckingText(brand),
        ),
        details = details(f, includePayment = false),
        callout = brand.contactLine?.let { "Questions? Contact ${brand.businessName}: $it" },
        button = f.manageUrl?.let { "See ${f.bookingNoun}" to it },
        footerNote = customerFooter(brand, f),
    )

    private fun refundFailedContent(brand: EmailBrand, f: BookingFacts, refundText: String, lateRelease: Boolean) = Content(
        template = REFUND_FAILED,
        subject = "About your refund from ${brand.businessName}",
        preheader = "We couldn't send your refund of $refundText. ${brand.businessName} will arrange it.",
        headline = "We couldn't send your refund",
        paragraphs = listOf(
            if (lateRelease) {
                "Hi ${firstName(f.customerName)}, your payment for ${f.serviceLabel} on ${f.whenText} came after we had " +
                    "stopped keeping the time for you. We tried to refund the full $refundText, but it couldn't go back to " +
                    "the card or account you paid with."
            } else {
                "Hi ${firstName(f.customerName)}, we tried to refund $refundText for your ${f.bookingNoun} (${f.reference}), " +
                    "but it couldn't go back to the card or account you paid with."
            },
            "${brand.businessName} has been told and will contact you to refund you another way. We're sorry about that.",
        ),
        details = details(f, includePayment = false),
        callout = brand.contactLine?.let { "Questions? Contact ${brand.businessName}: $it" },
        button = if (lateRelease) null else f.manageUrl?.let { "See ${f.bookingNoun}" to it },
        footerNote = customerFooter(brand, f),
    )

    fun teamInvitation(brand: EmailBrand, inviter: String, role: String?, acceptUrl: String) = Content(
        template = TEAM_INVITATION,
        subject = "$inviter invited you to ${brand.businessName} on bookanything",
        preheader = "Join ${brand.businessName} on bookanything.",
        headline = "You're invited to ${brand.businessName}",
        paragraphs = listOf(
            "$inviter has invited you to join ${brand.businessName} on bookanything" +
                (role?.let { " as ${if (it == "staff") "a member of staff" else withArticle(it)}." } ?: "."),
            "Sign in or create an account with this email address to accept. The link is only for you, so please don't forward it.",
        ),
        details = emptyList(),
        button = "Accept invitation" to acceptUrl,
        footerNote = "If you don't know what this is about, you can ignore this email.",
    )

    fun newBookingForBusiness(brand: EmailBrand, n: NewBookingFacts) = Content(
        template = NEW_BOOKING_FOR_BUSINESS,
        subject =
        (if (n.needsApproval) "Approval needed: " else "New ${n.booking.bookingNoun}: ") +
            "${n.booking.customerName}, ${n.booking.whenText}",
        preheader = "${n.booking.customerName} booked ${n.booking.serviceLabel} for ${n.booking.whenText}.",
        headline = if (n.needsApproval) "New request to approve" else "New ${n.booking.bookingNoun}",
        paragraphs = listOf(
            "${n.booking.customerName} booked ${n.booking.serviceLabel}." +
                if (n.needsApproval) " It's waiting for your approval." else "",
        ),
        details = buildList {
            add("Customer" to n.booking.customerName)
            n.customerEmail?.let { add("Email" to it) }
            n.customerPhone?.let { add("Phone" to it) }
            add("What" to n.booking.serviceLabel)
            add("When" to n.booking.whenText)
            n.booking.withText?.let { add("With" to it) }
            n.booking.paymentText?.let { add("Payment" to it) }
            add("Status" to n.statusText)
            add("Reference" to n.booking.reference)
        },
        callout = "If they answered your booking questions, you can read the answers in your dashboard.",
        button = (if (n.needsApproval) "See request" else "Open dashboard") to n.dashboardUrl,
        footerNote = "You got this email because you manage ${brand.businessName} on bookanything.",
    )

    /** 80% of this month's cap for texts is used (docs/specs/sms.md S11). */
    fun smsCapWarning(brand: EmailBrand, texts: Long, capText: String, settingsUrl: String) = Content(
        template = SMS_CAP_WARNING,
        subject = "Text reminders: you've used 80% of this month's limit",
        preheader = "${brand.businessName} has sent $texts text reminders this month, close to your limit of $capText.",
        headline = "You're close to your limit for text reminders",
        paragraphs = listOf(
            "${brand.businessName} has sent $texts text reminders this month. That's 80% of your monthly limit of $capText.",
            "When you reach the limit, we'll stop sending texts until next month. We'll still send email reminders.",
        ),
        details = emptyList(),
        button = "Raise the limit" to settingsUrl,
        footerNote = smsFooter(brand),
    )

    /** The cap for texts is reached: no more go out this month (S10, S11). */
    fun smsCapReached(brand: EmailBrand, texts: Long, capText: String, settingsUrl: String) = Content(
        template = SMS_CAP_REACHED,
        subject = "We've stopped your text reminders until next month",
        preheader = "${brand.businessName} has reached its monthly limit of $capText for text reminders.",
        headline = "You've reached your limit for text reminders",
        paragraphs = listOf(
            "${brand.businessName} has sent $texts text reminders this month. That's your full monthly limit of $capText.",
            "We won't send more texts until next month, unless you raise the limit. We'll still send email reminders.",
        ),
        details = emptyList(),
        button = "Raise the limit" to settingsUrl,
        footerNote = smsFooter(brand),
    )

    /** A payment for texts failed: they stop until the card is fixed (S12). */
    fun smsPaymentFailed(brand: EmailBrand, settingsUrl: String) = Content(
        template = SMS_PAYMENT_FAILED,
        subject = "Your text reminders have stopped: we couldn't take a payment",
        preheader = "We couldn't take the payment for ${brand.businessName}'s text reminders.",
        headline = "Your text reminders have stopped",
        paragraphs = listOf(
            "We couldn't take the payment for ${brand.businessName}'s text reminders, so we've stopped sending " +
                "them. We'll still send email reminders.",
            "Add a card that works and we'll start sending texts again straight away.",
        ),
        details = emptyList(),
        button = "Update your card" to settingsUrl,
        footerNote = smsFooter(brand),
    )

    private fun smsFooter(brand: EmailBrand) =
        "You got this email because you own ${brand.businessName} on bookanything and turned on text reminders."

    private fun withArticle(word: String) =
        (if (word.firstOrNull()?.lowercaseChar() in setOf('a', 'e', 'i', 'o', 'u')) "an " else "a ") + word

    // ---- Rendering ----

    fun toMessage(brand: EmailBrand, content: Content, to: String, replyTo: String? = brand.contactEmail, idempotencyKey: String? = null) =
        EmailMessage(
            to = to, subject = content.subject.take(200), text = text(brand, content), html = html(brand, content),
            template = content.template, fromName = brand.businessName, replyTo = replyTo, idempotencyKey = idempotencyKey,
        )

    fun text(brand: EmailBrand, c: Content): String = buildString {
        appendLine(c.headline)
        appendLine()
        c.paragraphs.forEach { appendLine(it); appendLine() }
        if (c.details.isNotEmpty()) {
            val width = c.details.maxOf { it.first.length }
            c.details.forEach { (k, v) -> appendLine("${(k + ":").padEnd(width + 1)} $v") }
            appendLine()
        }
        c.callout?.let { appendLine(it); appendLine() }
        c.button?.let { (label, url) -> appendLine("$label: $url"); appendLine() }
        c.secondaryLink?.let { (label, url) -> appendLine("$label: $url"); appendLine() }
        c.closing.forEach { appendLine(it); appendLine() }
        appendLine("--")
        appendLine(brand.businessName)
        brand.contactLine?.let { appendLine(it) }
        brand.address?.let { appendLine(it) }
        appendLine()
        append(c.footerNote)
        if (brand != PLATFORM_BRAND) append(" Sent by bookanything for ").append(brand.businessName).append('.')
    }

    fun html(brand: EmailBrand, c: Content): String = EmailHtml.render(brand, c)
}
