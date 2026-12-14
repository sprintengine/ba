package ie.bookanything.sms

import com.stripe.param.InvoiceCreateParams
import com.stripe.param.checkout.SessionCreateParams
import ie.bookanything.booking.BookingRepository
import ie.bookanything.business.BusinessRepository
import ie.bookanything.jobs.JobWorker
import ie.bookanything.notifications.SendResult
import ie.bookanything.notifications.SmsMessage
import ie.bookanything.notifications.SmsSender
import ie.bookanything.payments.StripePaymentProvider
import ie.bookanything.support.Api
import ie.bookanything.support.Clinic
import ie.bookanything.support.DEFAULT_NOW
import ie.bookanything.support.FakeStripeGateway
import ie.bookanything.support.Fixtures
import ie.bookanything.support.MutableClock
import ie.bookanything.support.StripeTest
import ie.bookanything.support.TestConfig
import ie.bookanything.support.TestEnv
import ie.bookanything.support.assertStatus
import ie.bookanything.support.b
import ie.bookanything.support.i
import ie.bookanything.support.jsonOf
import ie.bookanything.support.obj
import ie.bookanything.support.s
import ie.bookanything.support.unique
import ie.bookanything.support.withApp
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import java.time.Instant
import java.util.UUID
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

private fun id(clinic: Clinic): UUID = UUID.fromString(clinic.id)

/**
 * Text reminders (docs/specs/sms.md): the card through Checkout in setup mode, the cap, the emails at 80% and 100%, the
 * monthly bill from the texts that Twilio accepted, and what a failed payment stops. Twilio is a fake sender here.
 */
class TextRemindersTest {
    private class Texts : SmsSender {
        override val enabled = true
        var status = "sent"
        val sent = CopyOnWriteArrayList<SmsMessage>()
        override fun send(message: SmsMessage): SendResult {
            sent += message
            return SendResult(status, "SM${sent.size}")
        }
    }

    private class World {
        val clock = MutableClock(DEFAULT_NOW)
        val texts = Texts()
        val gateway = FakeStripeGateway()
        val env = TestEnv(
            clock, TestConfig.config(stripe = StripeTest.config),
            payments = StripePaymentProvider(gateway, StripeTest.config, clock), sms = texts,
            stripeGateway = gateway, smsCharger = StripeSmsCharger(gateway),
        )
        val worker = JobWorker(env.ctx)
        val reminders = SmsReminders(texts, env.ctx.config.urls, clock)

        /** The owner has added a card for texts, with [capCents]. */
        fun card(clinic: Clinic, capCents: Int = 2000, customer: String? = "cus_${unique("t")}") {
            Fixtures.sql("UPDATE businesses SET stripe_customer_id = ? WHERE id = ?", customer, id(clinic))
            Fixtures.sql(
                "INSERT INTO sms_settings (business_id, enabled, cap_cents, payment_method_id, card_brand, card_last4, updated_at) " +
                    "VALUES (?, true, ?, 'pm_card', 'visa', '4242', now())",
                id(clinic), capCents,
            )
        }

        /** [count] texts that Twilio accepted earlier, at [at]. */
        fun earlier(clinic: Clinic, count: Int, at: Instant = clock.instant()) = env.db.txBlocking(id(clinic)) { conn ->
            repeat(count) { SmsRepository.record(conn, id(clinic), null, unique("earlier"), true, "SM0", at) }
        }

        /** Runs the reminder text for [bookingId], as the reminder job does. */
        fun remind(clinic: Clinic, bookingId: String, phone: String = "+353870000001") = env.db.txBlocking(id(clinic)) { conn ->
            val business = BusinessRepository.findById(conn, id(clinic))!!
            val booking = BookingRepository.get(conn, id(clinic), UUID.fromString(bookingId))!!
            reminders.send(conn, business, booking, phone)
        }

        fun accepted(clinic: Clinic): Int =
            Fixtures.sqlAll("SELECT id FROM sms_messages WHERE business_id = ? AND status = 'accepted'", id(clinic)).size

        fun emails(template: String) = env.email.sent.filter { it.template == template }

        // The test database is shared, so billing also sees other tests' businesses: look only at this one's calls.
        private fun key(clinic: Clinic) = "bookanything-sms-${clinic.id}-"
        fun invoices(clinic: Clinic) = gateway.invoices.filter { it.options?.idempotencyKey.orEmpty().startsWith(key(clinic)) }
        fun items(clinic: Clinic) = gateway.invoiceItems.filter { it.options?.idempotencyKey.orEmpty().startsWith(key(clinic)) }
        fun pays(clinic: Clinic) = gateway.invoicePays.filter { it.second.orEmpty().startsWith(key(clinic)) }
    }

    private suspend fun book(api: Api, clinic: Clinic, time: String = "09:00"): String =
        Fixtures.book(api, clinic, "Consult", "2026-10-06T$time:00+01:00")["booking"]!!.s("id")

    @Test
    fun `S1 S13 no text goes out without a card, on a paid plan too`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            Fixtures.sql("UPDATE businesses SET plan = 'pro', plan_status = 'active' WHERE id = ?", id(clinic))
            w.remind(clinic, book(api, clinic))
            assertTrue(w.texts.sent.isEmpty())
            assertEquals(0, w.accepted(clinic))
        }
    }

    @Test
    fun `S4 S5 S9 a Free business with a card sends a reminder with a short link that opens the booking`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            w.card(clinic)
            val booking = book(api, clinic)
            w.remind(clinic, booking)
            val text = w.texts.sent.single()
            assertEquals("+353870000001", text.to)
            assertTrue(text.body.startsWith("Reminder: Consult at Test Clinic"), text.body)
            assertNotNull(SmsText.length(text.body))
            assertTrue(SmsText.length(text.body)!! <= SmsText.MAX)
            assertEquals(1, w.accepted(clinic))

            // The job runs again: the same reminder isn't sent twice.
            w.remind(clinic, booking)
            assertEquals(1, w.texts.sent.size)

            val code = text.body.substringAfter("/m/")
            assertEquals(ShortLinks.LENGTH, code.length)
            // Only a hash of the code is kept, as with manage tokens.
            val stored = Fixtures.sqlAll("SELECT code_hash FROM short_links WHERE booking_id = ?", UUID.fromString(booking))
            assertTrue(stored.isNotEmpty() && code !in stored)
            val link = api.get("/v1/public/short-links/$code").obj()
            assertStatus(HttpStatusCode.OK, api.get("/v1/public/manage/${link.s("token")}"))
            assertStatus(HttpStatusCode.NotFound, api.get("/v1/public/short-links/abcdefghjk"))
            assertStatus(HttpStatusCode.NotFound, api.get("/v1/public/short-links/nope"))
        }
    }

    @Test
    fun `S9 a text that Twilio rejects is not counted or charged`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            w.card(clinic)
            w.texts.status = "failed"
            w.remind(clinic, book(api, clinic))
            assertEquals(1, w.texts.sent.size)
            assertEquals(0, w.accepted(clinic))
            val sms = api.get("${clinic.base}/sms", clinic.owner.token).obj()
            assertEquals(0, sms.i("textsThisMonth"))
        }
    }

    @Test
    fun `S10 S11 the cap stops texts, with one email at 80 percent and one when it is reached`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            // A cap of EUR 1 is 11 texts. Eight went out already this month.
            w.card(clinic, capCents = 100)
            w.earlier(clinic, 8)
            val bookings = listOf("09:00", "10:00", "11:00", "12:00").map { book(api, clinic, it) }

            w.remind(clinic, bookings[0]) // 9 texts, 81 cents: past 80%.
            w.remind(clinic, bookings[1]) // 10 texts, 90 cents.
            w.worker.drain()
            assertEquals(1, w.emails("sms_cap_warning").size)
            assertTrue(w.emails("sms_cap_reached").isEmpty())

            w.remind(clinic, bookings[2]) // 11 texts, 99 cents: no room for another.
            w.remind(clinic, bookings[3])
            w.worker.drain()
            assertEquals(3, w.texts.sent.size)
            assertEquals(11, w.accepted(clinic))
            assertEquals(1, w.emails("sms_cap_warning").size)
            val reached = w.emails("sms_cap_reached").single()
            assertEquals(clinic.owner.email, reached.to)

            val sms = api.get("${clinic.base}/sms", clinic.owner.token).obj()
            assertEquals(listOf(11, 99, 100), listOf(sms.i("textsThisMonth"), sms.i("centsThisMonth"), sms.i("capCents")))

            // Raising the cap lets texts go out again.
            assertStatus(
                HttpStatusCode.OK,
                api.patch("${clinic.base}/sms", jsonOf("enabled" to true, "capCents" to 500), clinic.owner.token),
            )
            w.remind(clinic, bookings[3])
            assertEquals(4, w.texts.sent.size)
        }
    }

    @Test
    fun `S12 a failed payment for texts, or a plan that is past due, stops texts`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            w.card(clinic)
            Fixtures.sql("UPDATE sms_settings SET payment_failed_at = now() WHERE business_id = ?", id(clinic))
            w.remind(clinic, book(api, clinic, "09:00"))
            assertTrue(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))

            Fixtures.sql("UPDATE sms_settings SET payment_failed_at = NULL WHERE business_id = ?", id(clinic))
            Fixtures.sql("UPDATE businesses SET plan = 'pro', plan_status = 'past_due' WHERE id = ?", id(clinic))
            w.remind(clinic, book(api, clinic, "10:00"))
            assertTrue(w.texts.sent.isEmpty())
        }
    }

    @Test
    fun `S3 the owner can change the cap and switch texts off only once a card is added`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            val before = api.get("${clinic.base}/sms", clinic.owner.token).obj()
            assertEquals(listOf(true, false, 9), listOf(before.b("available"), before.b("enabled"), before.i("priceCents")))
            val body = jsonOf("enabled" to true, "capCents" to 1000)
            assertStatus(HttpStatusCode.Conflict, api.patch("${clinic.base}/sms", body, clinic.owner.token))
            w.card(clinic)
            val off = api.patch("${clinic.base}/sms", jsonOf("enabled" to false, "capCents" to 1000), clinic.owner.token).obj()
            assertEquals(listOf(false, 1000), listOf(off.b("enabled"), off.i("capCents")))
            assertStatus(
                HttpStatusCode.BadRequest,
                api.patch("${clinic.base}/sms", jsonOf("enabled" to true, "capCents" to 50), clinic.owner.token),
            )
            w.remind(clinic, book(api, clinic))
            assertTrue(w.texts.sent.isEmpty())
        }
    }

    @Test
    fun `S2 a Free business adds the card through Checkout in setup mode, and the return saves it with the cap`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            val res = api.post(
                "${clinic.base}/sms/card",
                jsonOf("capCents" to 3000, "returnUrl" to "http://localhost:3000/dashboard/${clinic.slug}/settings/billing"),
                clinic.owner.token,
            )
            assertStatus(HttpStatusCode.OK, res)
            assertTrue(res.obj().s("url").startsWith("https://checkout.stripe.test/"))
            val session = w.gateway.sessions.single().params
            assertEquals(SessionCreateParams.Mode.SETUP, session.mode)
            assertEquals("sms_card", session.metadata["kind"])
            assertEquals("3000", session.metadata["capCents"])
            assertTrue(session.successUrl.contains("texts=success&session_id={CHECKOUT_SESSION_ID}"))
            // Free has no customer yet: one is made, and kept for later.
            assertEquals(1, w.gateway.customers.size)
            val customer = session.customer
            assertEquals(customer, Fixtures.sqlAll("SELECT stripe_customer_id FROM businesses WHERE id = ?", id(clinic)).single())

            val method = w.gateway.saveCard("cs_setup_1", customer, session.metadata)
            val sms = api.post("${clinic.base}/sms/card/confirm", jsonOf("sessionId" to "cs_setup_1"), clinic.owner.token).obj()
            assertEquals(listOf(true, 3000, "4242"), listOf(sms.b("enabled"), sms.i("capCents"), sms["card"]!!.s("last4")))
            assertEquals(listOf(customer to method), w.gateway.defaultPaymentMethods.toList())

            // Another business's session can't be confirmed here.
            val other = Fixtures.clinic(api)
            w.gateway.saveCard("cs_setup_2", customer, session.metadata + ("businessId" to other.id))
            api.post("${clinic.base}/sms/card/confirm", jsonOf("sessionId" to "cs_setup_2"), clinic.owner.token)
            assertEquals(1, w.gateway.defaultPaymentMethods.size)
        }
    }

    @Test
    fun `S2 the webhook saves the card when the owner never comes back`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            val customer = "cus_${unique("w")}"
            Fixtures.sql("UPDATE businesses SET stripe_customer_id = ? WHERE id = ?", customer, id(clinic))
            val metadata = mapOf("kind" to "sms_card", "businessId" to clinic.id, "capCents" to "1500")
            w.gateway.saveCard("cs_setup_hook", customer, metadata)
            webhook(
                api, w,
                StripeTest.event(
                    "checkout.session.completed",
                    mapOf(
                        "id" to "cs_setup_hook", "object" to "checkout.session", "mode" to "setup", "status" to "complete",
                        "metadata" to metadata,
                    ),
                ),
            )
            w.worker.drain()
            val sms = api.get("${clinic.base}/sms", clinic.owner.token).obj()
            assertEquals(listOf(true, 1500), listOf(sms.b("enabled"), sms.i("capCents")))
        }
    }

    @Test
    fun `S8 a Free business gets its own invoice for last month's texts, finalized and paid, once`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            w.card(clinic, customer = "cus_free_${unique("f")}")
            w.earlier(clinic, 12)
            // November starts at midnight in Dublin (UTC in winter); billing waits an hour after that.
            w.clock.instant = Instant.parse("2026-11-01T00:30:00Z")
            w.env.ctx.smsBilling.run()
            assertTrue(w.invoices(clinic).isEmpty())
            w.clock.instant = Instant.parse("2026-11-01T01:00:00Z")
            w.env.ctx.smsBilling.run()
            w.env.ctx.smsBilling.run()

            val key = "bookanything-sms-${clinic.id}-2026-10"
            val invoice = w.invoices(clinic).single()
            assertEquals(InvoiceCreateParams.CollectionMethod.CHARGE_AUTOMATICALLY, invoice.params.collectionMethod)
            assertEquals(InvoiceCreateParams.PendingInvoiceItemsBehavior.EXCLUDE, invoice.params.pendingInvoiceItemsBehavior)
            assertEquals("sms", (invoice.params.metadata as Map<*, *>)["kind"])
            assertEquals("$key-invoice", invoice.options?.idempotencyKey)
            val item = w.items(clinic).single()
            assertEquals(108L, item.params.amount)
            assertEquals(false, item.params.discountable)
            assertNotNull(item.params.invoice)
            assertEquals("$key-item", item.options?.idempotencyKey)
            assertTrue(item.params.invoice in w.gateway.finalized)
            assertEquals(listOf(item.params.invoice to "$key-pay"), w.pays(clinic))
            assertEquals(
                listOf("12 108 true"),
                Fixtures.sqlAll("SELECT texts || ' ' || cents || ' ' || paid FROM sms_charges WHERE business_id = ?", id(clinic)),
            )
        }
    }

    @Test
    fun `S8 a business with a plan gets one item on the plan's next invoice`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            w.card(clinic)
            Fixtures.sql(
                "UPDATE businesses SET plan = 'pro', plan_status = 'active', stripe_subscription_id = 'sub_texts' WHERE id = ?",
                id(clinic),
            )
            w.earlier(clinic, 3)
            w.clock.instant = Instant.parse("2026-11-01T02:00:00Z")
            w.env.ctx.smsBilling.run()
            assertTrue(w.invoices(clinic).isEmpty())
            val item = w.items(clinic).single()
            assertEquals(27L, item.params.amount)
            assertEquals(false, item.params.discountable)
            assertEquals(null, item.params.invoice)
            assertEquals("bookanything-sms-${clinic.id}-2026-10-item", item.options?.idempotencyKey)
        }
    }

    @Test
    fun `S12 a declined card stops texts and emails the owner, and a new card pays the invoice and starts them again`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            val customer = "cus_decline_${unique("d")}"
            w.card(clinic, customer = customer)
            w.earlier(clinic, 5)
            w.gateway.declineCustomers += customer
            w.clock.instant = Instant.parse("2026-11-01T02:00:00Z")
            w.env.ctx.smsBilling.run()
            w.worker.drain()
            assertEquals(clinic.owner.email, w.emails("sms_payment_failed").single { it.to == clinic.owner.email }.to)
            assertTrue(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))
            w.remind(clinic, Fixtures.book(api, clinic, "Consult", "2026-11-03T09:00:00Z")["booking"]!!.s("id"))
            assertTrue(w.texts.sent.isEmpty())

            // A new card that is declined too leaves texts stopped: the debt is still unpaid.
            val invoice = w.pays(clinic).single().first
            w.gateway.declineCustomers += customer
            w.gateway.saveCard("cs_bad_card", customer, mapOf("kind" to "sms_card", "businessId" to clinic.id, "capCents" to "2000"))
            api.post("${clinic.base}/sms/card/confirm", jsonOf("sessionId" to "cs_bad_card"), clinic.owner.token)
            assertTrue(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))

            // Another new card pays the invoice at once, and texts start again.
            w.gateway.saveCard("cs_new_card", customer, mapOf("kind" to "sms_card", "businessId" to clinic.id, "capCents" to "2000"))
            api.post("${clinic.base}/sms/card/confirm", jsonOf("sessionId" to "cs_new_card"), clinic.owner.token)
            assertEquals(invoice, w.gateway.invoicePays.last().first)
            assertFalse(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))
        }
    }

    @Test
    fun `S12 Stripe's invoice paid event starts texts again`() {
        val w = World()
        withApp(w.env) { api ->
            val clinic = Fixtures.clinic(api)
            val customer = "cus_paid_${unique("p")}"
            w.card(clinic, customer = customer)
            w.earlier(clinic, 2)
            w.gateway.declineCustomers += customer
            w.clock.instant = Instant.parse("2026-11-01T02:00:00Z")
            w.env.ctx.smsBilling.run()
            val invoice = w.pays(clinic).single().first
            webhook(
                api, w,
                StripeTest.event("invoice.paid", mapOf("id" to invoice, "object" to "invoice", "metadata" to mapOf("kind" to "sms"))),
            )
            w.worker.drain()
            assertFalse(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))

            // A failure for that invoice that arrives late, after it was paid, doesn't stop texts again.
            val failed = mapOf("id" to invoice, "object" to "invoice", "status" to "open", "metadata" to mapOf("kind" to "sms"))
            webhook(api, w, StripeTest.event("invoice.payment_failed", failed))
            w.worker.drain()
            assertFalse(api.get("${clinic.base}/sms", clinic.owner.token).obj().b("paymentFailed"))
        }
    }

    private suspend fun webhook(api: Api, w: World, payload: String) {
        val res = api.client.post("/v1/webhooks/stripe") {
            header("Stripe-Signature", StripeTest.signature(payload, StripeTest.WEBHOOK_SECRET, w.clock.instant().epochSecond))
            contentType(ContentType.Application.Json)
            setBody(payload)
        }
        assertStatus(HttpStatusCode.OK, res)
    }
}
