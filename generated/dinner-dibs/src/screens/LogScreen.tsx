import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { findComponent, findField } from "../appSpec";
import { Button } from "../components/Button";
import { ChipSelect } from "../components/ChipSelect";
import { Field } from "../components/Field";
import { muted, theme } from "../theme";
import type { DinnerStore } from "../store";

const intro = findComponent("log", "intro");
const mealField = findField("picks", "meal");
const noteField = findField("picks", "note");

export function LogScreen({ store, onLogged }: { store: DinnerStore; onLogged: () => void }) {
  const { members, view, addPick } = store;
  const suggested = view.next?.name ?? members[0]?.name ?? "";
  const [picker, setPicker] = useState(suggested);
  const [meal, setMeal] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPicker(suggested);
  }, [suggested]);

  const submit = () => {
    if (!picker) return setError("Choose who picked dinner.");
    if (!meal.trim()) return setError("Add what or where you ate.");
    addPick({ picker, meal, note });
    setMeal("");
    setNote("");
    setError(null);
    onLogged();
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{intro?.title}</Text>
      <Text style={styles.body}>{intro?.body}</Text>

      <Text style={styles.label}>Who picked</Text>
      <ChipSelect options={members} selected={picker} suggested={suggested} onSelect={setPicker} />

      <Field
        label={mealField?.label ?? "What / where"}
        value={meal}
        placeholder={mealField?.placeholder}
        onChangeText={setMeal}
      />
      <Field
        label={noteField?.label ?? "Note"}
        value={note}
        placeholder={noteField?.placeholder}
        onChangeText={setNote}
      />

      {!!error && <Text style={styles.error}>{error}</Text>}
      <Button label="Log this pick" onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 14 },
  title: { color: theme.text, fontSize: 22, fontWeight: "800" },
  body: { color: muted, fontSize: 15, lineHeight: 21 },
  label: { color: theme.text, fontSize: 14, fontWeight: "600" },
  error: { color: theme.accent, fontSize: 14, fontWeight: "600" }
});
