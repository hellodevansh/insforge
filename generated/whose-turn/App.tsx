import { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { theme, metadata } from "./src/theme";
import { useDinerStore } from "./src/store";
import { TonightScreen } from "./src/screens/TonightScreen";
import { RosterScreen } from "./src/screens/RosterScreen";
import { StatsScreen } from "./src/screens/StatsScreen";

const tabs = [
  { id: "tonight", label: "Tonight", icon: "\u{1F37D}\u{FE0F}" },
  { id: "roster", label: "Roster", icon: "\u{1F465}" },
  { id: "stats", label: "Stats", icon: "\u{1F4CA}" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("tonight");
  const store = useDinerStore();

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>{metadata.emojiIcon}</Text>
        <Text style={styles.headerTitle}>
          {activeTab === "tonight"
            ? "Whose turn tonight?"
            : activeTab === "roster"
              ? "The crew"
              : "Pick history"}
        </Text>
      </View>

      {activeTab === "tonight" && (
        <TonightScreen
          diners={store.diners}
          nextPicker={store.nextPicker}
          onRecordPick={store.recordPick}
        />
      )}
      {activeTab === "roster" && (
        <RosterScreen
          diners={store.diners}
          onAddDiner={store.addDiner}
          onRemoveDiner={store.removeDiner}
        />
      )}
      {activeTab === "stats" && <StatsScreen diners={store.diners} />}

      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <Pressable key={tab.id} style={styles.tab} onPress={() => setActiveTab(tab.id)}>
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text
              style={{
                color: tab.id === activeTab ? theme.primary : theme.text,
                fontSize: 10,
              }}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.background },
  header: {
    height: 48,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  headerEmoji: { fontSize: 23 },
  headerTitle: { fontSize: 19, fontWeight: "700", color: theme.text },
  tabs: {
    height: 76,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 10,
    backgroundColor: theme.surface,
  },
  tab: { alignItems: "center", gap: 3, minWidth: 60 },
  tabIcon: { fontSize: 20 },
});
