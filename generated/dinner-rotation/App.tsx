import { useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { roster, seedHistory } from "./src/data";
import { recordPick } from "./src/rotation";
import { mutedText, theme } from "./src/theme";
import type { DinnerPick } from "./src/types";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LogScreen } from "./src/screens/LogScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";

type TabId = "home" | "log" | "history";

const tabs: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "home", label: "Up Next", icon: "🍽️" },
  { id: "log", label: "Log Pick", icon: "＋" },
  { id: "history", label: "History", icon: "📜" }
];

const titles: Record<TabId, string> = {
  home: "Dinner Rotation",
  log: "Log a dinner pick",
  history: "History & fairness"
};

export default function App() {
  const [history, setHistory] = useState<DinnerPick[]>(seedHistory);
  const [tab, setTab] = useState<TabId>("home");

  const onRecord = useMemo(
    () =>
      (input: { pickerId: string; place: string; note?: string }) => {
        setHistory((current) => recordPick(current, input));
        setTab("home");
      },
    []
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{titles[tab]}</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {tab === "home" && <HomeScreen roster={roster} history={history} />}
        {tab === "log" && <LogScreen roster={roster} history={history} onRecord={onRecord} />}
        {tab === "history" && <HistoryScreen roster={roster} history={history} />}
      </ScrollView>
      <View style={[styles.tabBar, { backgroundColor: theme.surface }]}>
        {tabs.map((entry) => {
          const active = entry.id === tab;
          return (
            <Pressable key={entry.id} style={styles.tab} onPress={() => setTab(entry.id)}>
              <Text style={styles.tabIcon}>{entry.icon}</Text>
              <Text style={[styles.tabLabel, { color: active ? theme.primary : mutedText }]}>
                {entry.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 6 },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 110 },
  tabBar: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingBottom: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: `${theme.text}1A`
  },
  tab: { flex: 1, alignItems: "center", gap: 3 },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, fontWeight: "700" }
});
