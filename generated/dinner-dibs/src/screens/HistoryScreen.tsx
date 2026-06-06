import { Pressable, StyleSheet, Text, View } from "react-native";
import { findComponent } from "../appSpec";
import { BarChart } from "../components/BarChart";
import { faint, muted, radius, theme } from "../theme";
import type { DinnerStore } from "../store";

const timeline = findComponent("history", "timeline");

export function HistoryScreen({ store }: { store: DinnerStore }) {
  const { members, picks, view, undoPick } = store;
  const ordered = [...picks].sort((a, b) => b.at - a.at);
  const chartData = members.map((member) => ({ label: member.name, value: view.countsByName[member.name] ?? 0 }));

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{timeline?.title}</Text>
      {ordered.length === 0 && <Text style={styles.empty}>{timeline?.emptyText}</Text>}

      {ordered.map((pick) => (
        <View key={pick.id} style={styles.row}>
          <View style={styles.dot} />
          <View style={styles.rowBody}>
            <Text style={styles.picker}>{pick.picker} picked</Text>
            <Text style={styles.meal}>{pick.meal}</Text>
            {!!pick.note && <Text style={styles.note}>{pick.note}</Text>}
          </View>
          <Pressable accessibilityRole="button" onPress={() => undoPick(pick.id)} hitSlop={8}>
            <Text style={styles.undo}>Undo</Text>
          </Pressable>
        </View>
      ))}

      <BarChart title="Picks per friend" data={chartData} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  title: { color: theme.text, fontSize: 22, fontWeight: "800" },
  empty: { color: muted, fontSize: 15 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: faint,
    padding: 14
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary },
  rowBody: { flex: 1, gap: 2 },
  picker: { color: theme.text, fontSize: 15, fontWeight: "700" },
  meal: { color: theme.text, fontSize: 14 },
  note: { color: muted, fontSize: 13 },
  undo: { color: theme.accent, fontSize: 14, fontWeight: "700" }
});
