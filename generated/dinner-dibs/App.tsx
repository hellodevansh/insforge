import { useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { appSpec } from "./src/appSpec";
import { HistoryScreen } from "./src/screens/HistoryScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LogScreen } from "./src/screens/LogScreen";
import { useDinnerStore } from "./src/store";
import { faint, muted, theme } from "./src/theme";

const tabs = appSpec.navigation.tabs ?? [];

export default function App() {
  const store = useDinnerStore();
  const [screenId, setScreenId] = useState(appSpec.navigation.initialScreenId);
  const screen = appSpec.screens.find((candidate) => candidate.id === screenId) ?? appSpec.screens[0];

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>{appSpec.metadata.emojiIcon}</Text>
        <View>
          <Text style={styles.headerTitle}>{screen.title}</Text>
          <Text style={styles.headerSub}>{appSpec.metadata.name}</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {screenId === "home" && <HomeScreen store={store} />}
        {screenId === "log" && <LogScreen store={store} onLogged={() => setScreenId("home")} />}
        {screenId === "history" && <HistoryScreen store={store} />}
      </ScrollView>

      <View style={styles.tabs}>
        {tabs.map((tab) => {
          const active = tab.screenId === screenId;
          return (
            <Pressable
              key={tab.screenId}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
              onPress={() => setScreenId(tab.screenId)}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, { color: active ? theme.primary : muted }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.background },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingVertical: 12 },
  headerEmoji: { fontSize: 28 },
  headerTitle: { color: theme.text, fontSize: 20, fontWeight: "800" },
  headerSub: { color: muted, fontSize: 13 },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 110, gap: 12 },
  tabs: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: faint,
    backgroundColor: theme.surface,
    paddingVertical: 8
  },
  tab: { flex: 1, alignItems: "center", gap: 2 },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, fontWeight: "600" }
});
