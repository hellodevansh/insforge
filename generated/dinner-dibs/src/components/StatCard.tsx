import { StyleSheet, Text, View } from "react-native";
import { faint, muted, radius, theme } from "../theme";

type Props = { label: string; value: string | number };

export function StatCard({ label, value }: Props) {
  return (
    <View style={styles.stat}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: {
    backgroundColor: theme.surface,
    borderRadius: radius,
    padding: 18,
    borderWidth: 1,
    borderColor: faint
  },
  label: { color: muted, fontSize: 13, fontWeight: "600" },
  value: { color: theme.primary, fontSize: 30, fontWeight: "800", marginTop: 4 }
});
