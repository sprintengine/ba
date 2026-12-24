import { router, type Href } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { CalendarClock, Eye, EyeOff, Lock, Mail, MessageSquare, Phone, Timer, X } from "lucide-react-native";
import { errorMessage } from "@shared/api/client";
import { useCustomerGroups } from "@shared/api/hooks/use-business";
import { useUpdateBooking } from "@shared/api/hooks/use-bookings";
import type { BookingDetail as Detail, BookingSource } from "@shared/api/types";
import { bookingMinutes } from "@shared/booking/booking";
import { useCurrentBusiness } from "@shared/business/business-context";
import { bookingDetail as copy, sensitive as sensitiveCopy } from "@shared/copy/dashboard";
import { auditActionLabel, auditActorLabel, auditDetail } from "@shared/dashboard/booking-copy";
import { formatDuration } from "@shared/format";
import { useVocabulary } from "@shared/vocabulary";
import {
  Badge,
  Button,
  Card,
  Divider,
  Icon,
  IconButton,
  ListRow,
  ScreenScroll,
  Text,
  TextField,
  useTheme,
  useToast,
} from "~/ui";
import { radius, space } from "~/ui/tokens";
import { callNumber, sendEmail } from "~/lib/links";
import { logError } from "~/lib/logger";
import { BookingActionBar } from "./BookingActionBar";
import { useFmt } from "./fmt";
import { Callout, ColorDot, PersonAvatar, SectionTitle, StatusBadges } from "./parts";
import { PaymentLinkCard, PaymentSection } from "./PaymentSection";

/** Text the customer (the Messages app). */
export function sendMessage(phone: string) {
  return Linking.openURL(`sms:${phone.replace(/[^\d+]/g, "")}`).catch((e: unknown) =>
    logError(e, { link: "sms" }),
  );
}

/**
 * Everything about a booking, top to bottom (the website's drawer): who and when with its statuses, what needs doing
 * (actions), status notes, the customer and how to reach them, the service, payment, answers, notes and history.
 */
export function BookingDetail({
  booking: b,
  refreshing,
  onRefresh,
}: {
  booking: Detail;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <ScreenScroll
      testID="booking-detail"
      keyboardShouldPersistTaps="handled"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <Header booking={b} />
      <BookingActionBar key={b.id} booking={b} />
      <StatusCallouts booking={b} />
      {b.status === "held" && b.checkoutUrl ? (
        <PaymentLinkCard booking={b} checkoutUrl={b.checkoutUrl} />
      ) : null}
      <CustomerSection booking={b} />
      <ServiceSection booking={b} />
      <PaymentSection booking={b} />
      {b.answers.length > 0 ? <Answers booking={b} /> : null}
      <CustomerNote notes={b.customerNotes} />
      <InternalNotes key={`${b.id}-notes`} booking={b} />
      <History booking={b} />
    </ScreenScroll>
  );
}

function Header({ booking: b }: { booking: Detail }) {
  const fmt = useFmt();
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <PersonAvatar name={b.customer.name} size={48} />
        <View style={styles.flex}>
          <Text variant="title2" numberOfLines={2}>
            {b.customer.name}
          </Text>
          <Text variant="callout" tone="muted" numeric>
            {fmt.date(b.start, "dayMonthYear")} · {fmt.range(b.start, b.end)}
          </Text>
        </View>
      </View>
      <StatusBadges status={b.status} payment={b.paymentStatus} />
      <Text variant="footnote" tone="subtle" selectable accessibilityHint="Long press to copy">
        Reference {b.reference}
      </Text>
    </View>
  );
}

/** "Cancelled by the customer on Mon 12 Oct, 10:00". */
function cancelledText(b: Detail, customer: string, dateTime: (iso: string) => string): string {
  const { cancelled } = copy;
  const who =
    b.cancelledBy === "customer"
      ? cancelled.byCustomer(customer)
      : b.cancelledBy === "business"
        ? cancelled.byBusiness
        : b.cancelledBy === "system"
          ? cancelled.automatically
          : cancelled.unknown;
  return b.cancelledAt ? cancelled.on(who, dateTime(b.cancelledAt)) : who;
}

/** Held for payment, needs approval, or cancelled (by whom, when, why). */
function StatusCallouts({ booking: b }: { booking: Detail }) {
  const fmt = useFmt();
  const { v } = useVocabulary();
  return (
    <>
      {b.status === "held" && b.holdExpiresAt ? (
        <Callout tone="warning" icon={Timer}>
          {copy.waitingForPayment(fmt.time(b.holdExpiresAt))}
        </Callout>
      ) : null}
      {b.status === "pending_approval" ? (
        <Callout tone="info" icon={CalendarClock} testID="needs-approval">
          {copy.waitingForApproval(v("customer"))}
        </Callout>
      ) : null}
      {b.status === "cancelled" ? (
        <Callout tone="danger" icon={X}>
          {`${cancelledText(b, v("customer"), fmt.dateTime)}.${b.cancellationReason ? ` “${b.cancellationReason}”` : ""}`}
        </Callout>
      ) : null}
    </>
  );
}

/** Name and group, and how to reach them: call, message, email. "View profile" opens the customer. */
function CustomerSection({ booking: b }: { booking: Detail }) {
  const business = useCurrentBusiness();
  const { v } = useVocabulary();
  const groups = useCustomerGroups(business.id);
  const group = groups.data?.find((g) => g.id === (b.groupId ?? b.customer.groupId));
  const { phone, email } = b.customer;
  return (
    <View>
      <SectionTitle
        title={v("customer", { title: true })}
        action={
          <Button
            testID="view-profile"
            label={copy.summary.viewProfile}
            variant="ghost"
            size="sm"
            onPress={() => router.navigate(`/dashboard/${business.slug}/customers/${b.customer.id}` as Href)}
          />
        }
      />
      <Card padding={0}>
        <View style={styles.customer}>
          <Text weight="semibold">{b.customer.name}</Text>
          {group ? <Badge label={group.name} tone="brand" /> : null}
        </View>
        {phone ? (
          <>
            <Divider />
            <ListRow icon={Phone} title={phone} subtitle="Call" onPress={() => void callNumber(phone)} />
            <Divider inset={space[12]} />
            <ListRow
              icon={MessageSquare}
              title={phone}
              subtitle="Message"
              onPress={() => void sendMessage(phone)}
            />
          </>
        ) : null}
        {email ? (
          <>
            <Divider inset={phone ? space[12] : 0} />
            <ListRow icon={Mail} title={email} subtitle="Email" onPress={() => void sendEmail(email)} />
          </>
        ) : null}
        {!phone && !email ? (
          <>
            <Divider />
            <View style={styles.padded}>
              <Text variant="callout" tone="muted">
                {copy.summary.noContact}
              </Text>
            </View>
          </>
        ) : null}
      </Card>
    </View>
  );
}

/** The gaps kept free before and after; null without them. */
function gapText(before: number, after: number): string | null {
  const { gap } = copy.summary;
  if (before > 0 && after > 0) return gap.both(before, after);
  if (before > 0) return gap.before(before);
  return after > 0 ? gap.after(after) : null;
}

const BOOKED_FROM: Record<BookingSource, (when: string) => string> = {
  public: copy.summary.bookedOnPage,
  dashboard: copy.summary.bookedByTeam,
  api: copy.summary.bookedByApp,
  ai: copy.summary.bookedByAi,
};

/** Service and option, length, add-ons, resources, buffers, and where it was booked. */
function ServiceSection({ booking: b }: { booking: Detail }) {
  const fmt = useFmt();
  const buffers = gapText(b.bufferBeforeMinutes, b.bufferAfterMinutes);
  return (
    <View>
      <SectionTitle title={copy.summary.service} />
      <Card>
        <View style={styles.row}>
          <ColorDot color={b.service.color} />
          <Text weight="semibold" style={styles.flex}>
            {b.service.name}
            {b.option ? <Text tone="muted">{` · ${b.option.name}`}</Text> : null}
          </Text>
          <Text variant="callout" tone="muted" numeric>
            {formatDuration(bookingMinutes(b))}
          </Text>
        </View>
        {b.addons.map((a) => (
          <View key={a.id} style={[styles.row, styles.line]}>
            <Text variant="callout" tone="muted" style={styles.flex}>
              + {a.name}
              {a.extraMinutes ? ` (${formatDuration(a.extraMinutes)})` : ""}
            </Text>
            <Text variant="callout" tone="muted" numeric>
              {a.priceCents ? fmt.money(a.priceCents, { signed: true }) : ""}
            </Text>
          </View>
        ))}
        {b.resources.length > 0 ? (
          <View style={[styles.wrap, styles.line]}>
            {b.resources.map((r) => (
              <Badge key={r.id} label={r.name} />
            ))}
          </View>
        ) : null}
        {buffers ? (
          <Text variant="footnote" tone="subtle" style={styles.line}>
            {buffers}
          </Text>
        ) : null}
      </Card>
      <Text variant="footnote" tone="subtle" style={styles.after}>
        {BOOKED_FROM[b.source](fmt.dateTime(b.createdAt))}
      </Text>
    </View>
  );
}

/** Answers to the booking questions; sensitive ones stay hidden until shown. */
function Answers({ booking: b }: { booking: Detail }) {
  return (
    <View>
      <SectionTitle title={copy.answers.title} />
      <Card>
        <View style={styles.answers}>
          {b.answers.map((a) => (
            <Answer key={a.questionId} label={a.label} value={a.value} sensitive={a.sensitive} />
          ))}
        </View>
      </Card>
    </View>
  );
}

function Answer({ label, value, sensitive }: { label: string; value: string; sensitive: boolean }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(!sensitive);
  return (
    <View style={sensitive ? [styles.sensitive, { backgroundColor: colors.warningSoft }] : null}>
      <View style={styles.row}>
        <Text variant="callout" tone="muted" style={styles.flex}>
          {label}
        </Text>
        {sensitive ? (
          <View style={styles.row}>
            <Icon icon={Lock} size={14} color="warningSoftForeground" />
            <Text variant="footnote" tone="warning">
              {sensitiveCopy.label}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.row}>
        {shown ? (
          <Text style={styles.flex} selectable>
            {value || "—"}
          </Text>
        ) : (
          <Text style={styles.flex} tone="subtle" accessibilityLabel={copy.answers.hidden}>
            ••••••••••
          </Text>
        )}
        {sensitive ? (
          <IconButton
            icon={shown ? EyeOff : Eye}
            accessibilityLabel={shown ? `${copy.answers.hide}: ${label}` : `${copy.answers.show}: ${label}`}
            onPress={() => setShown((s) => !s)}
            size={18}
          />
        ) : null}
      </View>
      {sensitive ? (
        <Text variant="footnote" tone="warning">
          {sensitiveCopy.help}
        </Text>
      ) : null}
    </View>
  );
}

function CustomerNote({ notes }: { notes: string | null }) {
  const { v } = useVocabulary();
  const { colors } = useTheme();
  if (!notes) return null;
  return (
    <View>
      <SectionTitle title={copy.customerNote(v("customer"))} />
      <View
        style={[
          styles.quote,
          { backgroundColor: colors.surfaceSunken, borderLeftColor: colors.borderStrong },
        ]}
      >
        <Text variant="callout">{notes}</Text>
      </View>
    </View>
  );
}

/** Team-only notes: edit in place; Save or Discard once changed. */
function InternalNotes({ booking }: { booking: Detail }) {
  const business = useCurrentBusiness();
  const toast = useToast();
  const update = useUpdateBooking(business.id);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? booking.internalNotes ?? "";
  const dirty = draft !== null && draft !== (booking.internalNotes ?? "");
  const save = async () => {
    try {
      await update.mutateAsync({ id: booking.id, input: { internalNotes: value.trim() ? value : null } });
      toast.show(copy.notes.saved);
      setDraft(null);
    } catch (err) {
      toast.show(errorMessage(err), "danger");
    }
  };
  return (
    <View>
      <SectionTitle title={copy.notes.title} />
      <TextField
        testID="internal-notes"
        label={copy.notes.title}
        hint={copy.notes.onlyTeam}
        value={value}
        onChangeText={setDraft}
        multiline
      />
      {dirty ? (
        <View style={styles.noteActions}>
          <Button label={copy.notes.discard} variant="ghost" size="sm" onPress={() => setDraft(null)} />
          <Button
            testID="save-notes"
            label={copy.notes.save}
            size="sm"
            loading={update.isPending}
            onPress={() => void save()}
          />
        </View>
      ) : null}
    </View>
  );
}

/** The audit trail, newest first. */
function History({ booking }: { booking: Detail }) {
  const fmt = useFmt();
  const { v } = useVocabulary();
  const { colors } = useTheme();
  const events = [...booking.history].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  if (events.length === 0) return null;
  return (
    <View testID="booking-history">
      <SectionTitle title={copy.history.title} />
      <View style={styles.history}>
        {events.map((e, i) => {
          const detail = auditDetail(e, booking.currency, fmt.dateTime);
          return (
            <View key={e.id} style={styles.event} accessible>
              <View
                style={[styles.dot, { backgroundColor: i === 0 ? colors.brand : colors.borderStrong }]}
                accessibilityElementsHidden
              />
              <View style={styles.flex}>
                <Text variant="callout" weight="medium">
                  {auditActionLabel(e.action, v)}
                </Text>
                <Text variant="footnote" tone="muted">
                  {auditActorLabel(e, v)} · {fmt.dateTime(e.occurredAt)}
                </Text>
                {detail ? (
                  <Text variant="footnote" tone="muted">
                    {detail}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[3] },
  row: { flexDirection: "row", alignItems: "center", gap: space[2] },
  flex: { flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space[1.5] },
  line: { marginTop: space[2.5] },
  after: { marginTop: space[2] },
  customer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: space[2],
    padding: space[4],
  },
  padded: { padding: space[4] },
  answers: { gap: space[3] },
  sensitive: { padding: space[3], borderRadius: radius.lg, gap: space[1] },
  quote: { padding: space[3], borderRadius: radius.md, borderLeftWidth: space[0.5] },
  noteActions: { flexDirection: "row", justifyContent: "flex-end", gap: space[2], marginTop: space[2] },
  history: { gap: space[4] },
  event: { flexDirection: "row", gap: space[3] },
  dot: { width: space[2.5], height: space[2.5], borderRadius: radius.full, marginTop: space[1.5] },
});
