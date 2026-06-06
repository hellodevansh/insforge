import { StyleSheet, Text, View } from "react-native";
import { Avatar, Card, SectionLabel } from "../components/ui";
import {
  daysSinceLastPick,
  friendById,
  lastPick,
  nextPicker,
  upcomingOrder
} from "../rotation";
import { faintText, mutedText, radiusValue, theme } from "../theme";
import type { DinnerPick, Friend } from "../types";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function lastPickSummary(history: DinnerPick[], roster: Friend[]): string {
  const last = lastPick(history);
  if (!last) return "No dinners recorded yet.";
  const picker = friendById(roster, last.pickerId);
  return `${picker?.name ?? "Someone"} chose ${last.place}`;
}

export function HomeScreen({ roster, history }: { roster: Friend[]; history: DinnerPick[] }) {
  const next = nextPicker(roster, history);
  const last = lastPick(history);
  const lastFriend = friendById(roster, last?.pickerId);
  const order = upcomingOrder(roster, history);
  const sinceDays = daysSinceLastPick(history);

  return (
    <View style={styles.container}>
      <View style={[styles.hero, { backgroundColor: theme.primary, borderRadius: radiusValue }]}>
        <Text style={styles.heroEmoji}>🍽️</Text>
        <Text style={styles.heroTitle}>Whose turn to pick dinner?</Text>
        <Text style={styles.heroBody}>Six friends, one fair rotation. Never argue about it again.</Text>
      </View>

      <Card style={styles.nextCard}>
        <SectionLabel>Up next</SectionLabel>
        {next ? (
          <View style={styles.nextRow}>
            <Avatar friend={next} size={64} />
            <View style={styles.nextInfo}>
              <Text style={styles.nextName}>{next.name}</Text>
              <Text style={styles.nextHint}>It's their turn to choose where you eat.</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.nextHint}>Add friends to start the rotation.</Text>
        )}
      </Card>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{lastFriend?.name ?? "—"}</Text>
          <Text style={styles.statLabel}>Picked last</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{sinceDays === undefined ? "—" : `${sinceDays}d`}</Text>
          <Text style={styles.statLabel}>Since last dinner</Text>
        </Card>
      </View>

      <Card>
        <SectionLabel>Last picked</SectionLabel>
        <Text style={styles.lastSummary}>{lastPickSummary(history, roster)}</Text>
        {!!last && (
          <Text style={styles.lastMeta}>
            {formatDate(last.date)}
            {last.note ? ` · ${last.note}` : ""}
          </Text>
        )}
      </Card>

      <Card>
        <SectionLabel>Upcoming order</SectionLabel>
        {order.map((friend, index) => (
          <View
            key={friend.id}
            style={[styles.orderRow, index === order.length - 1 && styles.orderRowLast]}
          >
            <View style={[styles.orderBadge, index === 0 && styles.orderBadgeActive]}>
              <Text style={[styles.orderBadgeText, index === 0 && styles.orderBadgeTextActive]}>
                {index + 1}
              </Text>
            </View>
            <Avatar friend={friend} size={34} />
            <Text style={[styles.orderName, index === 0 && styles.orderNameActive]}>{friend.name}</Text>
            {index === 0 && <Text style={styles.orderTag}>Next</Text>}
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  hero: { padding: 22, gap: 6 },
  heroEmoji: { fontSize: 34 },
  heroTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  heroBody: { color: "#FFFFFFDD", fontSize: 14, lineHeight: 20 },
  nextCard: { borderColor: `${theme.primary}33`, borderWidth: 1.5 },
  nextRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  nextInfo: { flex: 1, gap: 4 },
  nextName: { color: theme.text, fontSize: 26, fontWeight: "800" },
  nextHint: { color: mutedText, fontSize: 14, lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1 },
  statValue: { color: theme.primary, fontSize: 22, fontWeight: "800" },
  statLabel: { color: mutedText, fontSize: 12, marginTop: 4 },
  lastSummary: { color: theme.text, fontSize: 17, fontWeight: "600" },
  lastMeta: { color: faintText, fontSize: 13, marginTop: 6 },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: `${theme.text}14`
  },
  orderRowLast: { borderBottomWidth: 0 },
  orderBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${theme.text}0F`
  },
  orderBadgeActive: { backgroundColor: theme.primary },
  orderBadgeText: { color: mutedText, fontSize: 12, fontWeight: "700" },
  orderBadgeTextActive: { color: "#FFFFFF" },
  orderName: { flex: 1, color: theme.text, fontSize: 16, fontWeight: "500" },
  orderNameActive: { fontWeight: "800" },
  orderTag: {
    color: theme.primary,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5
  }
});
