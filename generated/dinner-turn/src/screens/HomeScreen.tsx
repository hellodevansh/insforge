import { ScrollView, StyleSheet, Text, View } from "react-native";
import { appSpec } from "../appSpec";
import { Avatar, Caption, Card, PrimaryButton, SectionTitle } from "../components/ui";
import {
  completedRounds,
  lastPick,
  memberById,
  nextPicker,
  relativeTime,
  rotation,
} from "../logic";
import { hairline, mutedText, radius, theme } from "../theme";
import type { AppState } from "../types";

export function HomeScreen({
  state,
  onRecordPress,
}: {
  state: AppState;
  onRecordPress: () => void;
}) {
  const { members, picks } = state;
  const next = nextPicker(members, picks);
  const last = lastPick(picks);
  const lastMember = last ? memberById(members, last.memberId) : undefined;
  const upcoming = rotation(members, picks).slice(1, 4);
  const rounds = completedRounds(members, picks);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroKicker}>WHOSE TURN TONIGHT</Text>
        {next ? (
          <View style={styles.heroRow}>
            <Avatar emoji={next.emoji} size={64} />
            <View style={styles.heroNameWrap}>
              <Text style={styles.heroName}>{next.name}</Text>
              <Text style={styles.heroSub}>picks dinner next</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.heroName}>Add some friends to begin</Text>
        )}
      </View>

      <Card style={styles.lastCard}>
        <SectionTitle>Who picked last</SectionTitle>
        {last && lastMember ? (
          <View style={styles.lastRow}>
            <Avatar emoji={lastMember.emoji} size={40} />
            <View style={styles.lastInfo}>
              <Text style={styles.lastTitle}>
                {lastMember.name} chose {last.place}
              </Text>
              <Caption>
                {relativeTime(last.createdAt)}
                {last.note ? ` · ${last.note}` : ""}
              </Caption>
            </View>
          </View>
        ) : (
          <Caption>No dinners recorded yet. Log your first one below.</Caption>
        )}
      </Card>

      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{picks.length}</Text>
          <Caption>dinners logged</Caption>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{rounds}</Text>
          <Caption>full rounds</Caption>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statValue}>{members.length}</Text>
          <Caption>in the group</Caption>
        </Card>
      </View>

      {upcoming.length > 0 && (
        <View style={styles.section}>
          <SectionTitle>Up next after that</SectionTitle>
          <Card style={styles.queueCard}>
            {upcoming.map((entry, index) => (
              <View
                key={entry.member.id}
                style={[styles.queueRow, index > 0 && styles.queueDivider]}
              >
                <Text style={styles.queuePosition}>{index + 2}</Text>
                <Avatar emoji={entry.member.emoji} size={34} />
                <Text style={styles.queueName}>{entry.member.name}</Text>
                <Text style={styles.queueMeta}>
                  {entry.lastPickedAt
                    ? relativeTime(entry.lastPickedAt)
                    : "never picked"}
                </Text>
              </View>
            ))}
          </Card>
        </View>
      )}

      <PrimaryButton label="Record tonight's pick" onPress={onRecordPress} />
      <Text style={styles.footer}>{appSpec.metadata.tagline}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 36, gap: 16 },
  heroCard: {
    backgroundColor: theme.accent,
    borderRadius: radius,
    padding: 22,
  },
  heroKicker: {
    color: theme.background,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.4,
    opacity: 0.7,
  },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 14 },
  heroNameWrap: { flex: 1 },
  heroName: { color: theme.background, fontSize: 30, fontWeight: "900" },
  heroSub: { color: theme.background, fontSize: 14, opacity: 0.8, marginTop: 2 },
  lastCard: {},
  lastRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  lastInfo: { flex: 1 },
  lastTitle: { color: theme.text, fontSize: 16, fontWeight: "700" },
  statRow: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1, alignItems: "center", paddingVertical: 18 },
  statValue: { color: theme.primary, fontSize: 26, fontWeight: "900" },
  section: { gap: 0 },
  queueCard: { paddingVertical: 6 },
  queueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  queueDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hairline,
  },
  queuePosition: {
    color: mutedText,
    fontSize: 14,
    fontWeight: "800",
    width: 18,
    textAlign: "center",
  },
  queueName: { color: theme.text, fontSize: 16, fontWeight: "600", flex: 1 },
  queueMeta: { color: mutedText, fontSize: 13 },
  footer: {
    color: mutedText,
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
  },
});
