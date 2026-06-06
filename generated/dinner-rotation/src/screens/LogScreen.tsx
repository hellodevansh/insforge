import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Card, SectionLabel } from "../components/ui";
import { nextPicker } from "../rotation";
import { faintText, mutedText, radiusValue, theme } from "../theme";
import type { DinnerPick, Friend } from "../types";

type LogScreenProps = {
  roster: Friend[];
  history: DinnerPick[];
  onRecord: (input: { pickerId: string; place: string; note?: string }) => void;
};

export function LogScreen({ roster, history, onRecord }: LogScreenProps) {
  const suggested = nextPicker(roster, history);
  const [pickerId, setPickerId] = useState<string | undefined>(suggested?.id);
  const [place, setPlace] = useState("");
  const [note, setNote] = useState("");

  // Keep the suggested picker in sync as the rotation advances.
  useEffect(() => {
    setPickerId(suggested?.id);
  }, [suggested?.id]);

  const canSubmit = !!pickerId && place.trim().length > 0;

  function submit() {
    if (!pickerId || !place.trim()) return;
    onRecord({ pickerId, place, note });
    setPlace("");
    setNote("");
  }

  return (
    <View style={styles.container}>
      <Card>
        <SectionLabel>Who chose dinner?</SectionLabel>
        <View style={styles.chips}>
          {roster.map((friend) => {
            const selected = friend.id === pickerId;
            return (
              <Pressable
                key={friend.id}
                onPress={() => setPickerId(friend.id)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={styles.chipEmoji}>{friend.emoji}</Text>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{friend.name}</Text>
              </Pressable>
            );
          })}
        </View>
        {!!suggested && (
          <Text style={styles.suggestion}>Suggested: {suggested.name} is up next in the rotation.</Text>
        )}
      </Card>

      <Card>
        <SectionLabel>Where did you eat?</SectionLabel>
        <TextInput
          style={styles.input}
          placeholder="Restaurant or meal"
          placeholderTextColor={faintText}
          value={place}
          onChangeText={setPlace}
        />
        <View style={{ height: 12 }} />
        <SectionLabel>Note (optional)</SectionLabel>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="Anything worth remembering?"
          placeholderTextColor={faintText}
          value={note}
          onChangeText={setNote}
          multiline
        />
      </Card>

      <Pressable
        onPress={submit}
        disabled={!canSubmit}
        style={[styles.submit, !canSubmit && styles.submitDisabled]}
      >
        <Text style={styles.submitText}>Record dinner pick</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: `${theme.text}08`,
    borderWidth: 1.5,
    borderColor: "transparent"
  },
  chipSelected: { backgroundColor: `${theme.primary}1A`, borderColor: theme.primary },
  chipEmoji: { fontSize: 16 },
  chipText: { color: theme.text, fontSize: 15, fontWeight: "600" },
  chipTextSelected: { color: theme.primary },
  suggestion: { color: mutedText, fontSize: 13, marginTop: 12 },
  input: {
    backgroundColor: `${theme.text}06`,
    borderRadius: radiusValue / 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.text,
    fontSize: 16
  },
  inputMultiline: { minHeight: 64, textAlignVertical: "top" },
  submit: {
    backgroundColor: theme.primary,
    borderRadius: radiusValue,
    paddingVertical: 16,
    alignItems: "center"
  },
  submitDisabled: { opacity: 0.45 },
  submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" }
});
