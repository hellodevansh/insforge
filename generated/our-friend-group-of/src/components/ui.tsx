import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { AppRecord } from "../logic";
import { radius, theme } from "../theme";

export function Hero({ emoji, title, body }: { emoji?: string; title?: string; body?: string }) {
  return (
    <View style={[styles.hero, { backgroundColor: theme.primary, borderRadius: radius }]}>
      {!!emoji && <Text style={styles.heroEmoji}>{emoji}</Text>}
      {!!title && <Text style={styles.heroTitle}>{title}</Text>}
      {!!body && <Text style={styles.heroBody}>{body}</Text>}
    </View>
  );
}

export function CopyBlock({ title, body }: { title?: string; body?: string }) {
  return (
    <View style={styles.copy}>
      {!!title && <Text style={[styles.heading, { color: theme.text }]}>{title}</Text>}
      {!!body && <Text style={[styles.body, { color: theme.text }]}>{body}</Text>}
    </View>
  );
}

export function Stat({ title, value }: { title?: string; value: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderRadius: radius }]}>
      <Text style={[styles.label, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.statValue, { color: theme.primary }]}>{value}</Text>
    </View>
  );
}

export function TurnBanner({ lastPicker, nextPicker }: { lastPicker: string | null; nextPicker: string }) {
  return (
    <View style={[styles.turn, { backgroundColor: theme.accent, borderRadius: radius }]}>
      <Text style={styles.turnLabel}>Whose turn to pick dinner?</Text>
      <Text style={styles.turnNext}>{nextPicker || "Add the group"}</Text>
      <Text style={styles.turnLast}>
        {lastPicker ? `Last pick: ${lastPicker}` : "No dinner logged yet — start the rotation."}
      </Text>
    </View>
  );
}

export function RecordList({
  title,
  emptyText,
  records,
  onToggle
}: {
  title?: string;
  emptyText?: string;
  records: AppRecord[];
  onToggle: (recordId: string) => void;
}) {
  return (
    <View style={styles.list}>
      {!!title && <Text style={[styles.listTitle, { color: theme.text }]}>{title}</Text>}
      {records.length === 0 && <Text style={[styles.body, { color: theme.text }]}>{emptyText}</Text>}
      {records.map((record) => {
        const done = record.data.done === true;
        return (
          <Pressable
            key={record.id}
            accessibilityRole="button"
            onPress={() => onToggle(record.id)}
            style={[styles.record, { backgroundColor: theme.surface, borderRadius: radius }]}
          >
            <View style={styles.recordText}>
              <Text style={[styles.recordTitle, { color: theme.text }]}>
                {String(record.data.title ?? record.data.name ?? "Untitled")}
              </Text>
              <Text style={[styles.recordNote, { color: theme.text }]}>
                {String(record.data.note ?? "")}
              </Text>
            </View>
            <View style={[styles.check, { borderColor: theme.primary, backgroundColor: done ? theme.primary : "transparent" }]}>
              {done && <Text style={styles.checkMark}>✓</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

type FieldDef = { id: string; label: string; type: "text" | "number" | "boolean" | "select"; placeholder?: string };

export function RecordForm({
  fields,
  submitLabel,
  onSubmit
}: {
  fields: FieldDef[];
  submitLabel: string;
  onSubmit: (values: Record<string, unknown>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});

  function submit() {
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      const raw = values[field.id] ?? "";
      payload[field.id] = field.type === "number" ? Number(raw) : raw;
    }
    onSubmit(payload);
    setValues({});
  }

  return (
    <View style={styles.form}>
      {fields.map((field) => (
        <View key={field.id} style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>{field.label}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderRadius: radius / 2 }]}
            placeholder={field.placeholder}
            placeholderTextColor={`${theme.text}66`}
            keyboardType={field.type === "number" ? "numeric" : "default"}
            value={values[field.id] ?? ""}
            onChangeText={(text) => setValues((current) => ({ ...current, [field.id]: text }))}
          />
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={submit}
        style={[styles.primary, { backgroundColor: theme.primary, borderRadius: radius }]}
      >
        <Text style={styles.primaryText}>{submitLabel}</Text>
      </Pressable>
    </View>
  );
}

export function Progress({ title, value }: { title?: string; value: number }) {
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}>
      {!!title && <Text style={[styles.heading, { color: theme.text }]}>{title}</Text>}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { backgroundColor: theme.primary, width: `${value}%` }]} />
      </View>
    </View>
  );
}

export function BarChart({ title, values }: { title?: string; values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}>
      {!!title && <Text style={[styles.heading, { color: theme.text }]}>{title}</Text>}
      <View style={styles.bars}>
        {values.map((value, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: 24 + (value / max) * 72,
              borderRadius: 8,
              backgroundColor: index === values.length - 1 ? theme.accent : theme.primary
            }}
          />
        ))}
      </View>
    </View>
  );
}

export function Timeline({
  title,
  emptyText,
  records
}: {
  title?: string;
  emptyText?: string;
  records: AppRecord[];
}) {
  return (
    <View style={styles.list}>
      {!!title && <Text style={[styles.listTitle, { color: theme.text }]}>{title}</Text>}
      {records.length === 0 && <Text style={[styles.body, { color: theme.text }]}>{emptyText}</Text>}
      {records.map((record) => (
        <View key={record.id} style={styles.timelineRow}>
          <View style={[styles.dot, { backgroundColor: theme.primary }]} />
          <Text style={[styles.body, { color: theme.text }]}>
            {String(record.data.title ?? "Activity")}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20, gap: 6 },
  heroEmoji: { fontSize: 32 },
  heroTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  heroBody: { color: "#FFFFFF", fontSize: 14, opacity: 0.92 },
  copy: { gap: 6, paddingHorizontal: 2 },
  heading: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 14, opacity: 0.85 },
  stat: { padding: 18, gap: 6 },
  label: { fontSize: 13, fontWeight: "600", opacity: 0.7 },
  statValue: { fontSize: 34, fontWeight: "800" },
  turn: { padding: 20, gap: 4 },
  turnLabel: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", opacity: 0.9 },
  turnNext: { color: "#FFFFFF", fontSize: 28, fontWeight: "900" },
  turnLast: { color: "#FFFFFF", fontSize: 13, opacity: 0.92 },
  list: { gap: 10 },
  listTitle: { fontSize: 16, fontWeight: "700" },
  record: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, gap: 12 },
  recordText: { flex: 1, gap: 3 },
  recordTitle: { fontSize: 15, fontWeight: "700" },
  recordNote: { fontSize: 13, opacity: 0.75 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  checkMark: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  form: { gap: 14 },
  inputGroup: { gap: 6 },
  input: { paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  primary: { paddingVertical: 15, alignItems: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  card: { padding: 18, gap: 12 },
  progressTrack: { height: 12, borderRadius: 10, backgroundColor: "#00000014", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 10 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 100 },
  timelineRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 }
});
