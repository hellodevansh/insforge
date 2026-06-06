import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useState } from "react";
import { theme } from "../theme";
import type { Diner } from "../types";

type Props = {
  diners: Diner[];
  nextPicker: Diner | undefined;
  onRecordPick: (id: string, restaurant: string) => void;
};

export function TonightScreen({ diners, nextPicker, onRecordPick }: Props) {
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [restaurant, setRestaurant] = useState("");

  const sorted = [...diners].sort((a, b) => a.picks - b.picks);

  function handleConfirmPick() {
    if (!pickingId) return;
    onRecordPick(pickingId, restaurant || "Somewhere great");
    setPickingId(null);
    setRestaurant("");
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroEmoji}>{"\u{1F37D}\u{FE0F}"}</Text>
        <Text style={styles.heroTitle}>Whose Turn</Text>
        <Text style={styles.heroBody}>
          The person who picked least goes next. No more arguments.
        </Text>
      </View>

      <View style={styles.stat}>
        <Text style={styles.statLabel}>Next picker</Text>
        <Text style={styles.statValue}>{nextPicker?.name ?? "—"}</Text>
      </View>

      <Text style={styles.sectionTitle}>Rotation order</Text>
      {sorted.length === 0 && (
        <Text style={styles.emptyText}>Add your crew in the Roster tab.</Text>
      )}
      {sorted.map((diner) => (
        <View key={diner.id} style={styles.card}>
          <View style={styles.cardRow}>
            <View style={styles.cardInfo}>
              <Text style={styles.cardName}>
                {diner.id === nextPicker?.id ? "\u{1F449} " : ""}
                {diner.name}
              </Text>
              <Text style={styles.cardDetail}>
                {diner.picks} pick{diner.picks !== 1 ? "s" : ""}
                {diner.lastPick ? ` \u2022 Last: ${diner.lastPick}` : ""}
              </Text>
            </View>
            <Pressable
              style={styles.pickButton}
              onPress={() => setPickingId(pickingId === diner.id ? null : diner.id)}
            >
              <Text style={styles.pickButtonText}>
                {pickingId === diner.id ? "Cancel" : "Picked!"}
              </Text>
            </Pressable>
          </View>
          {pickingId === diner.id && (
            <View style={styles.pickForm}>
              <TextInput
                style={styles.input}
                placeholder="Where did they choose?"
                placeholderTextColor={`${theme.text}66`}
                value={restaurant}
                onChangeText={setRestaurant}
              />
              <Pressable style={styles.confirmButton} onPress={handleConfirmPick}>
                <Text style={styles.confirmText}>Confirm pick</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 100 },
  hero: {
    backgroundColor: theme.primary,
    borderRadius: theme.radius,
    padding: 20,
    gap: 4,
    marginBottom: 12,
  },
  heroEmoji: { fontSize: 32 },
  heroTitle: { color: "#FFFFFF", fontSize: 26, fontWeight: "800", letterSpacing: -1 },
  heroBody: { color: "#FFFFFF", opacity: 0.85, lineHeight: 19 },
  stat: {
    backgroundColor: theme.surface,
    borderRadius: theme.radius,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statLabel: { color: theme.text, fontSize: 12, opacity: 0.62 },
  statValue: { color: theme.primary, fontSize: 30, fontWeight: "800" },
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
  card: {
    backgroundColor: theme.surface,
    borderRadius: theme.radius,
    padding: 15,
    marginBottom: 8,
  },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardInfo: { flex: 1, gap: 3 },
  cardName: { fontWeight: "700", fontSize: 15, color: theme.text },
  cardDetail: { opacity: 0.52, fontSize: 12, color: theme.text },
  pickButton: {
    backgroundColor: theme.accent,
    borderRadius: theme.radius / 2,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pickButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  pickForm: { marginTop: 10, gap: 8 },
  input: {
    backgroundColor: theme.background,
    color: theme.text,
    borderRadius: theme.radius / 2,
    padding: 14,
    fontSize: 14,
  },
  confirmButton: {
    backgroundColor: theme.primary,
    borderRadius: theme.radius,
    padding: 14,
    alignItems: "center",
  },
  confirmText: { color: "#FFFFFF", fontWeight: "800" },
});
