import { Pressable, StyleSheet, Text, View } from "react-native";
import { faint, muted, theme } from "../theme";
import type { Member } from "../types";

type Props = {
  options: Member[];
  selected: string;
  suggested?: string;
  onSelect: (name: string) => void;
};

export function ChipSelect({ options, selected, suggested, onSelect }: Props) {
  return (
    <View style={styles.row}>
      {options.map((member) => {
        const active = member.name === selected;
        return (
          <Pressable
            key={member.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(member.name)}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.chipText, active && styles.activeText]}>
              {member.emoji} {member.name}
            </Text>
            {member.name === suggested && !active && <Text style={styles.hint}>next</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: faint,
    backgroundColor: theme.surface
  },
  active: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { color: theme.text, fontSize: 14, fontWeight: "600" },
  activeText: { color: "#FFFFFF" },
  hint: { color: muted, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }
});
