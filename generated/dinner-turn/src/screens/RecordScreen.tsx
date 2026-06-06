import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Avatar, Caption, PrimaryButton, SectionTitle } from "../components/ui";
import { nextPicker } from "../logic";
import { faintText, hairline, mutedText, radius, theme } from "../theme";
import type { AppState } from "../types";

export function RecordScreen({
  state,
  onSave,
}: {
  state: AppState;
  onSave: (input: { memberId: string; place: string; note?: string }) => void;
}) {
  const { members, picks } = state;
  const suggested = useMemo(() => nextPicker(members, picks), [members, picks]);
  const [memberId, setMemberId] = useState<string | undefined>(suggested?.id);
  const [place, setPlace] = useState("");
  const [note, setNote] = useState("");

  // Keep the suggested picker selected as the rotation changes underneath us.
  useEffect(() => {
    setMemberId((current) => current ?? suggested?.id);
  }, [suggested?.id]);

  const canSave = Boolean(memberId) && place.trim().length > 0;

  function save() {
    if (!memberId || !canSave) return;
    onSave({ memberId, place: place.trim(), note: note.trim() || undefined });
    setPlace("");
    setNote("");
    setMemberId(undefined);
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Record who picked</Text>
      <Caption>Log tonight&apos;s choice so the rotation stays fair.</Caption>

      <View style={styles.section}>
        <SectionTitle>Who picked?</SectionTitle>
        {suggested && (
          <Caption>Suggested: {suggested.name} (it&apos;s their turn)</Caption>
        )}
        <View style={styles.chips}>
          {members.map((member) => {
            const selected = member.id === memberId;
            return (
              <Pressable
                key={member.id}
                accessibilityRole="button"
                onPress={() => setMemberId(member.id)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Avatar emoji={member.emoji} size={26} highlighted={selected} />
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {member.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle>Where did you eat?</SectionTitle>
        <TextInput
          style={styles.input}
          value={place}
          onChangeText={setPlace}
          placeholder="e.g. Pho House"
          placeholderTextColor={faintText}
        />
      </View>

      <View style={styles.section}>
        <SectionTitle>Notes (optional)</SectionTitle>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={note}
          onChangeText={setNote}
          placeholder="Anything memorable?"
          placeholderTextColor={faintText}
          multiline
        />
      </View>

      <PrimaryButton label="Save pick" onPress={save} disabled={!canSave} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 36, gap: 18 },
  title: { color: theme.text, fontSize: 26, fontWeight: "900" },
  section: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: hairline,
  },
  chipSelected: {
    borderColor: theme.primary,
    backgroundColor: `${theme.primary}22`,
  },
  chipText: { color: mutedText, fontSize: 15, fontWeight: "600" },
  chipTextSelected: { color: theme.text },
  input: {
    backgroundColor: theme.surface,
    borderRadius: radius / 1.6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: theme.text,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: hairline,
  },
  multiline: { minHeight: 88, textAlignVertical: "top" },
});
