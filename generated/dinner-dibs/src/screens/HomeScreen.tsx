import { StyleSheet, Text, View } from "react-native";
import { findComponent } from "../appSpec";
import { Card } from "../components/Card";
import { Hero } from "../components/Hero";
import { StatCard } from "../components/StatCard";
import { faint, muted, radius, theme } from "../theme";
import type { DinnerStore } from "../store";

const hero = findComponent("home", "hero");

export function HomeScreen({ store }: { store: DinnerStore }) {
  const { members, picks, view } = store;
  const { next, last, countsByName } = view;

  return (
    <View style={styles.screen}>
      <Hero emoji={hero?.emoji ?? "🍽️"} title={hero?.title ?? ""} body={hero?.body ?? ""} />

      <View style={[styles.nextUp, { borderColor: theme.primary }]}>
        <Text style={styles.kicker}>Up next</Text>
        {next ? (
          <Text style={styles.nextName}>
            {next.emoji} {next.name}
          </Text>
        ) : (
          <Text style={styles.nextName}>Add your crew</Text>
        )}
        <Text style={styles.lastLine}>
          {last ? `${last.picker} picked last — ${last.meal}` : "No dinners logged yet."}
        </Text>
      </View>

      <StatCard label="Dinners logged" value={picks.length} />

      <Card title="The crew">
        {members.map((member) => {
          const isNext = member.id === next?.id;
          return (
            <View key={member.id} style={styles.memberRow}>
              <Text style={styles.memberName}>
                {member.emoji} {member.name}
              </Text>
              <View style={styles.memberMeta}>
                {isNext && <Text style={styles.badge}>up next</Text>}
                <Text style={styles.memberCount}>{countsByName[member.name] ?? 0} picks</Text>
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  nextUp: { backgroundColor: theme.surface, borderRadius: radius, padding: 18, borderWidth: 2, gap: 4 },
  kicker: { color: muted, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  nextName: { color: theme.text, fontSize: 26, fontWeight: "800" },
  lastLine: { color: muted, fontSize: 14 },
  memberRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: faint
  },
  memberName: { color: theme.text, fontSize: 16, fontWeight: "600" },
  memberMeta: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: {
    color: "#FFFFFF",
    backgroundColor: theme.primary,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden"
  },
  memberCount: { color: muted, fontSize: 13 }
});
