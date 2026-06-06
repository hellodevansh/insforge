import { StyleSheet, Text, TextInput, View } from "react-native";
import { faint, muted, radius, theme } from "../theme";

type Props = {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (value: string) => void;
};

export function Field({ label, value, placeholder, onChangeText }: Props) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={muted}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { color: theme.text, fontSize: 14, fontWeight: "600" },
  input: {
    backgroundColor: theme.surface,
    borderRadius: radius / 2,
    borderWidth: 1,
    borderColor: faint,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: theme.text,
    fontSize: 15
  }
});
