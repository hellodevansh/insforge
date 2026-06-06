import { useReducer, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { appSpec } from "./src/appSpec";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { RecordScreen } from "./src/screens/RecordScreen";
import { initialState, reducer } from "./src/state";
import { appEmoji, hairline, mutedText, theme } from "./src/theme";

type TabId = "home" | "record" | "history";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "home", label: "Tonight", icon: appEmoji },
  { id: "record", label: "Record", icon: "＋" },
  { id: "history", label: "History", icon: "↗" },
];

const TITLES: Record<TabId, string> = {
  home: appSpec.metadata.name,
  record: "Record a pick",
  history: "Rotation history",
};

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [tab, setTab] = useState<TabId>("home");

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />

      <View style={styles.header}>
        <Text style={styles.headerEmoji}>{appEmoji}</Text>
        <Text style={styles.headerTitle}>{TITLES[tab]}</Text>
      </View>

      <View style={styles.body}>
        {tab === "home" && (
          <HomeScreen state={state} onRecordPress={() => setTab("record")} />
        )}
        {tab === "record" && (
          <RecordScreen
            state={state}
            onSave={(input) => {
              dispatch({ type: "record", input });
              setTab("home");
            }}
          />
        )}
        {tab === "history" && <HistoryScreen state={state} />}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((item) => {
          const active = item.id === tab;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
              onPress={() => setTab(item.id)}
            >
              <Text style={styles.tabIcon}>{item.icon}</Text>
              <Text style={[styles.tabLabel, { color: active ? theme.primary : mutedText }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.background },
  header: {
    height: 56,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerEmoji: { fontSize: 24 },
  headerTitle: { color: theme.text, fontSize: 20, fontWeight: "800", flex: 1 },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: theme.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hairline,
    paddingBottom: 18,
    paddingTop: 10,
  },
  tab: { flex: 1, alignItems: "center", gap: 3 },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, fontWeight: "700" },
});
