import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Avatar, Caption, Card, SectionTitle } from "../components/ui";
import {
  memberById,
  pickCount,
  relativeTime,
  rotation,
  sortPicksNewestFirst,
} from "../logic";
import { hairline, theme } from "../theme";
import type { AppState } from "../types";

export function HistoryScreen({ state }: { state: AppState }) {
  const { members, picks } = state;
  const standings = rotation(members, picks);
  const maxCount = Math.max(1, ...members.map((m) => pickCount(picks, m.id)));
  const timeline = sortPicksNewestFirst(picks);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.section}>
        <SectionTitle>Picks per friend</SectionTitle>
        <Card>
          {standings.map((entry, index) => (
            <View
              key={entry.member.id}
              style={[styles.barRow, index > 0 && styles.divider]}
            >
              <Avatar emoji={entry.member.emoji} size={32} />
              <View style={styles.barBody}>
                <View style={styles.barHeader}>
                  <Text style={styles.barName}>{entry.member.name}</Text>
                  <Text style={styles.barCount}>{entry.pickCount}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${(entry.pickCount / maxCount) * 100}%` },
                    ]}
                  />
                </View>
                <Caption>
                  {entry.lastPickedAt
                    ? `last picked ${relativeTime(entry.lastPickedAt)}`
                    : "never picked"}
                </Caption>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <View style={styles.section}>
        <SectionTitle>Recent dinners</SectionTitle>
        {timeline.length === 0 ? (
          <Card>
            <Caption>Nothing logged yet.</Caption>
          </Card>
        ) : (
          <Card style={styles.timelineCard}>
            {timeline.map((pick, index) => {
              const member = memberById(members, pick.memberId);
              return (
                <View
                  key={pick.id}
                  style={[styles.timelineRow, index > 0 && styles.divider]}
                >
                  <Avatar emoji={member?.emoji ?? "🍽️"} size={34} />
                  <View style={styles.timelineBody}>
                    <Text style={styles.timelineTitle}>
                      {member?.name ?? "Someone"} · {pick.place}
                    </Text>
                    <Caption>
                      {relativeTime(pick.createdAt)}
                      {pick.note ? ` · ${pick.note}` : ""}
                    </Caption>
                  </View>
                </View>
              );
            })}
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 36, gap: 18 },
  section: { gap: 0 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  barBody: { flex: 1, gap: 5 },
  barHeader: { flexDirection: "row", justifyContent: "space-between" },
  barName: { color: theme.text, fontSize: 15, fontWeight: "700" },
  barCount: { color: theme.primary, fontSize: 15, fontWeight: "800" },
  barTrack: {
    height: 8,
    borderRadius: 6,
    backgroundColor: theme.background,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 6, backgroundColor: theme.primary },
  timelineCard: { paddingVertical: 6 },
  timelineRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  timelineBody: { flex: 1 },
  timelineTitle: { color: theme.text, fontSize: 15, fontWeight: "700" },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hairline,
    paddingTop: 12,
  },
});
