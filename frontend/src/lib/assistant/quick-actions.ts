/** Starting points shown before a conversation (pure). Prompts are phrased in the business's own words. */
import type { MemberRole } from "@/lib/api/types";
import { permissionsFor } from "@/lib/business/permissions";
import { assistantQuestions } from "@/lib/copy/account";

export type QuickAction =
  | { kind: "ask"; id: string; label: string; prompt: string }
  | { kind: "link"; id: string; label: string; path: string };

type Words = { booking: string; bookings: string; customer: string };

export function quickActions(role: MemberRole, words: Words): QuickAction[] {
  const b = words.bookings.toLowerCase();
  const actions: QuickAction[] = [
    {
      kind: "ask",
      id: "today",
      label: assistantQuestions.today,
      prompt: assistantQuestions.todayAsk(b),
    },
    { kind: "ask", id: "free", label: assistantQuestions.free, prompt: assistantQuestions.freeAsk },
    {
      kind: "ask",
      id: "time-off",
      label: assistantQuestions.timeOff,
      prompt: assistantQuestions.timeOffAsk,
    },
  ];
  if (permissionsFor(role).viewReports) {
    actions.push({
      kind: "ask",
      id: "week",
      label: assistantQuestions.lastWeek,
      prompt: assistantQuestions.lastWeekAsk(b),
    });
  }
  actions.push({
    kind: "link",
    id: "new",
    label: assistantQuestions.newBooking(words.booking.toLowerCase()),
    path: "bookings?new=1",
  });
  return actions;
}
