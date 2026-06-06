import { useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { appSpec } from "./src/spec";
import { radius, theme } from "./src/theme";
import { useAppStore } from "./src/store";
import { HomeScreen } from "./src/screens/HomeScreen";
import { CreateScreen } from "./src/screens/CreateScreen";
import { PulseScreen } from "./src/screens/PulseScreen";

const tabs = appSpec.navigation.tabs ?? [];

export default function App() {
  const store = useAppStore();
  const [screenId, setScreenId] = useState(appSpec.navigation.initialScreenId);
  const screen = appSpec.screens.find((item) => item.id === screenId) ?? appSpec.screens[0];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>{appSpec.metadata.emojiIcon}</Text>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{screen.title}</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.stack}>
          {screen.id === "home" && <HomeScreen store={store} />}
          {screen.id === "create" && <CreateScreen store={store} />}
          {screen.id === "pulse" && <PulseScreen store={store} />}
        </View>
      </ScrollView>
      <View style={[styles.tabs, { backgroundColor: theme.surface, borderRadius: radius }]}>
        {tabs.map((tab) => {
          const active = tab.screenId === screen.id;
          return (
            <Pressable
              key={tab.screenId}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.tab}
              onPress={() => setScreenId(tab.screenId)}
            >
              <Text style={[styles.tabIcon, { opacity: active ? 1 : 0.6 }]}>{tab.icon}</Text>
              <Text style={{ color: active ? theme.primary : theme.text, fontSize: 11, fontWeight: active ? "800" : "500" }}>
                {tab.label}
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
  header: { height: 52, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 10 },
  headerEmoji: { fontSize: 24 },
  headerTitle: { fontSize: 20, fontWeight: "800" },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 110 },
  stack: { gap: 14 },
  tabs: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
    flexDirection: "row",
    paddingVertical: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8
  },
  tab: { flex: 1, alignItems: "center", gap: 3 },
  tabIcon: { fontSize: 20 }
});
