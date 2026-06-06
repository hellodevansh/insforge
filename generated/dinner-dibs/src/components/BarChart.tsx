import { StyleSheet, Text, View } from "react-native";
import { faint, muted, radius, theme } from "../theme";

type Datum = { label: string; value: number };
type Props = { title: string; data: Datum[] };

export function BarChart({ title, data }: Props) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.rows}>
        {data.map((datum) => (
          <View key={datum.label} style={styles.row}>
            <Text style={styles.name}>{datum.label}</Text>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.round((datum.value / max) * 100)}%`, backgroundColor: datum.value ? theme.primary : faint }
                ]}
              />
            </View>
            <Text style={styles.count}>{datum.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: theme.surface, borderRadius: radius, padding: 18, borderWidth: 1, borderColor: faint, gap: 12 },
  title: { color: theme.text, fontSize: 16, fontWeight: "700" },
  rows: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { color: theme.text, fontSize: 14, width: 52 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: theme.background, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 6 },
  count: { color: muted, fontSize: 13, width: 20, textAlign: "right" }
});
