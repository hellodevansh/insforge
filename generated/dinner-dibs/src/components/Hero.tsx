import { StyleSheet, Text, View } from "react-native";
import { radius, theme } from "../theme";

type Props = { emoji: string; title: string; body: string };

export function Hero({ emoji, title, body }: Props) {
  return (
    <View style={styles.hero}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: theme.primary, borderRadius: radius, padding: 22, gap: 6 },
  emoji: { fontSize: 34 },
  title: { color: "#FFFFFF", fontSize: 24, fontWeight: "800" },
  body: { color: "#FFFFFFEE", fontSize: 15, lineHeight: 21 }
});
