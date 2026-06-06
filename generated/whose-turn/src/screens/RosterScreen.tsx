import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useState } from "react";
import { theme } from "../theme";
import type { Diner } from "../types";

type Props = {
  diners: Diner[];
  onAddDiner: (name: string) => void;
  onRemoveDiner: (id: string) => void;
};

export function RosterScreen({ diners, onAddDiner, onRemoveDiner }: Props) {
  const [name, setName] = useState("");

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddDiner(trimmed);
    setName("");
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <Text style={styles.heading}>Manage your group</Text>
        <Text style={styles.body}>Add or remove diners from the rotation.</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Add a friend"
            placeholderTextColor={`${theme.text}66`}
            value={name}
            onChangeText={setName}
            onSubmitEditing={handleAdd}
          />
        </View>
        <Pressable style={styles.primary} onPress={handleAdd}>
          <Text style={styles.primaryText}>Add to crew</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Current members</Text>
      {diners.length === 0 && (
        <Text style={styles.emptyText}>No one here yet. Add your friends!</Text>
      )}
      {diners.map((diner) => (
        <View key={diner.id} style={styles.record}>
          <View style={styles.recordInfo}>
            <Text style={styles.recordName}>{diner.name}</Text>
            <Text style={styles.recordNote}>
              {diner.picks} pick{diner.picks !== 1 ? "s" : ""}
            </Text>
          </View>
          <Pressable style={styles.removeButton} onPress={() => onRemoveDiner(diner.id)}>
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 100 },
  intro: { paddingHorizontal: 3, gap: 4, marginBottom: 14 },
  heading: { fontSize: 15, fontWeight: "700", color: theme.text },
  body: { opacity: 0.62, lineHeight: 19, color: theme.text },
  form: { gap: 12, marginBottom: 20 },
  inputGroup: { gap: 5 },
  label: { fontSize: 12, opacity: 0.62, color: theme.text },
  input: {
    backgroundColor: theme.surface,
    color: theme.text,
    borderRadius: theme.radius / 2,
    padding: 14,
    fontSize: 14,
  },
  primary: {
    backgroundColor: theme.primary,
    borderRadius: theme.radius,
    padding: 15,
    alignItems: "center",
  },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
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
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  recordInfo: { flex: 1, gap: 3 },
  recordName: { fontWeight: "700", fontSize: 15, color: theme.text },
  recordNote: { opacity: 0.52, fontSize: 12, color: theme.text },
  removeButton: { paddingHorizontal: 12, paddingVertical: 6 },
  removeText: { color: "#FF4444", fontWeight: "600", fontSize: 13 },
});
