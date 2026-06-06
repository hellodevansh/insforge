import { ScrollView, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";
import type { Diner } from "../types";

type Props = {
  diners: Diner[];
};

export function StatsScreen({ diners }: Props) {
  const maxPicks = Math.max(1, ...diners.map((d) => d.picks));
  const sorted = [...diners].sort((a, b) => b.picks - a.picks);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.heading}>Picks per person</Text>
        <View style={styles.bars}>
          {sorted.map((diner) => (
            <View key={diner.id} style={styles.barRow}>
              <Text style={styles.barLabel}>{diner.name}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${(diner.picks / maxPicks) * 100}%`,
                      backgroundColor:
                        diner.picks === Math.min(...diners.map((d) => d.picks))
                          ? theme.accent
                          : theme.primary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barValue}>{diner.picks}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Recent picks</Text>
      {sorted.filter((d) => d.lastPick).length === 0 && (
        <Text style={styles.emptyText}>No picks recorded yet.</Text>
      )}
      {sorted
        .filter((d) => d.lastPick)
        .map((diner) => (
          <View key={diner.id} style={styles.record}>
            <Text style={styles.recordName}>{diner.name}</Text>
            <Text style={styles.recordNote}>{diner.lastPick}</Text>
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 100 },
  card: {
    backgroundColor: theme.surface,
    borderRadius: theme.radius,
    padding: 16,
    gap: 13,
    marginBottom: 12,
  },
  heading: { fontSize: 15, fontWeight: "700", color: theme.text },
  bars: { gap: 10 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barLabel: { width: 60, fontSize: 12, color: theme.text, fontWeight: "600" },
  barTrack: {
    flex: 1,
    height: 16,
    borderRadius: 8,
    backgroundColor: `${theme.text}11`,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 8 },
  barValue: { width: 24, fontSize: 12, color: theme.text, fontWeight: "700", textAlign: "right" },
  sectionTitle: {
    color: theme.text,
    fontSize: 11,
    opacity: 0.55,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 7,
  },
  emptyText: { color: theme.text, opacity: 0.62, lineHeight: 19 },
  record: {
    backgroundColor: theme.surface,
    borderRadius: theme.radius,
    padding: 15,
    gap: 3,
    marginBottom: 8,
  },
  recordName: { fontWeight: "700", fontSize: 15, color: theme.text },
  recordNote: { opacity: 0.52, fontSize: 12, color: theme.text },
});
