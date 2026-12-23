import { StyleSheet, View } from "react-native";
import { Globe } from "lucide-react-native";
import { timeStep } from "@shared/copy/booking";
import { newBooking } from "@shared/copy/dashboard";
import { timeZoneLabel } from "@shared/format";
import { Icon, Text } from "~/ui";
import { space } from "~/ui/tokens";

/** The phone's own zone (Hermes has Intl). */
export function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}

function cityOf(timeZone: string): string {
  return timeZone.split("/").pop()?.replace(/_/g, " ") ?? timeZone;
}

/** "Dublin time". */
export function cityTime(timeZone: string): string {
  return newBooking.timeZone(cityOf(timeZone));
}

/** "Times are in Dublin time (IST).", noting when that differs from the phone's zone. */
export function TimezoneNote({ timeZone }: { timeZone: string }) {
  const city = cityOf(timeZone);
  const differs = deviceTimeZone() !== timeZone;
  return (
    <View style={styles.row}>
      <Icon icon={Globe} size={14} color="subtleForeground" />
      <Text variant="footnote" tone="muted" style={styles.text}>
        {timeStep.timeZone(city, timeZoneLabel(timeZone))}
        {differs ? (
          <Text variant="footnote" tone="subtle">
            {" "}
            {timeStep.timeZoneDiffers}
          </Text>
        ) : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space[1.5] },
  text: { flex: 1 },
});
