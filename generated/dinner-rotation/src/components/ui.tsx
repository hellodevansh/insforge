import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { faintText, hairline, mutedText, radiusValue, theme } from "../theme";
import type { Friend } from "../types";

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Avatar({ friend, size = 44 }: { friend: Friend; size?: number }) {
  return (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{friend.emoji}</Text>
    </View>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.surface,
    borderRadius: radiusValue,
    padding: 16,
    borderWidth: 1,
    borderColor: hairline,
    shadowColor: "#0B1B3A",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 }
  },
  sectionLabel: {
    color: mutedText,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 10
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${theme.primary}1A`
  },
  empty: {
    paddingVertical: 22,
    alignItems: "center"
  },
  emptyText: {
    color: faintText,
    fontSize: 14
  }
});
