import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { faint, muted, radius, theme } from "../theme";

type Props = { title?: string; subtitle?: string; children?: ReactNode };

export function Card({ title, subtitle, children }: Props) {
  return (
    <View style={styles.card}>
      {!!title && <Text style={styles.title}>{title}</Text>}
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.surface,
    borderRadius: radius,
    padding: 18,
    gap: 6,
    borderWidth: 1,
    borderColor: faint
  },
  title: { color: theme.text, fontSize: 16, fontWeight: "700" },
  subtitle: { color: muted, fontSize: 14, lineHeight: 20 }
});
