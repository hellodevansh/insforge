import { StyleSheet, Text, View } from "react-native";
import { Avatar, Card, EmptyState, SectionLabel } from "../components/ui";
import { friendById, pickCounts } from "../rotation";
import { faintText, mutedText, theme } from "../theme";
import type { DinnerPick, Friend } from "../types";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function HistoryScreen({ roster, history }: { roster: Friend[]; history: DinnerPick[] }) {
  const counts = pickCounts(roster, history);
  const max = Math.max(1, ...counts.map((entry) => entry.count));
  const timeline = [...history].reverse();

  return (
    <View style={styles.container}>
      <Card>
        <SectionLabel>Fairness · picks per friend</SectionLabel>
        {counts.map((entry) => (
          <View key={entry.friend.id} style={styles.barRow}>
            <Text style={styles.barName}>
              {entry.friend.emoji} {entry.friend.name}
            </Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${(entry.count / max) * 100}%`, backgroundColor: theme.primary }
                ]}
              />
            </View>
            <Text style={styles.barCount}>{entry.count}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <SectionLabel>Dinner history</SectionLabel>
        {!timeline.length && <EmptyState text="No dinners recorded yet." />}
        {timeline.map((pick: DinnerPick, index) => {
          const picker = friendById(roster, pick.pickerId);
          return (
            <View
              key={pick.id}
              style={[styles.row, index === timeline.length - 1 && styles.rowLast]}
            >
              {picker ? <Avatar friend={picker} size={38} /> : null}
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle}>
                  {picker?.name ?? "Someone"} · {pick.place}
                </Text>
                <Text style={styles.rowMeta}>
                  {formatDate(pick.date)}
                  {pick.note ? ` · ${pick.note}` : ""}
                </Text>
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  barName: { width: 96, color: theme.text, fontSize: 14, fontWeight: "600" },
  barTrack: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: `${theme.text}0F`,
    overflow: "hidden"
  },
  barFill: { height: "100%", borderRadius: 6 },
  barCount: { width: 20, textAlign: "right", color: mutedText, fontSize: 14, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: `${theme.text}14`
  },
  rowLast: { borderBottomWidth: 0 },
  rowInfo: { flex: 1, gap: 3 },
  rowTitle: { color: theme.text, fontSize: 16, fontWeight: "600" },
  rowMeta: { color: faintText, fontSize: 13 }
});
