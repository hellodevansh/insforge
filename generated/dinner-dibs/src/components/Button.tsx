import { Pressable, StyleSheet, Text } from "react-native";
import { radius, theme } from "../theme";

type Props = { label: string; onPress: () => void; disabled?: boolean };

export function Button({ label, onPress, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: theme.primary, borderRadius: radius, paddingVertical: 14, alignItems: "center" },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
  label: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" }
});
