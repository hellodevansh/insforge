import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import type { AppSpec } from "@summon/contracts";
import { loadAppSpec, loadRecords, saveRecord } from "./src/lib/insforge";

const SPEC_URL = process.env.EXPO_PUBLIC_SPEC_URL ?? "";

export default function App() {
  const [spec, setSpec] = useState<AppSpec>();
  const [appId, setAppId] = useState("unknown");
  const [records, setRecords] = useState<Array<{ id: string; data: Record<string, unknown> }>>([]);
  const [screenId, setScreenId] = useState("home");

  useEffect(() => {
    if (!SPEC_URL) return;
    void loadAppSpec(SPEC_URL).then(async (loaded) => {
      setSpec(loaded.spec);
      setAppId(loaded.appId);
      setScreenId(loaded.spec.navigation.initialScreenId);
      const collection = loaded.spec.collections[0]?.id;
      if (collection) setRecords(await loadRecords(loaded.appId, collection));
    });
  }, []);

  const theme = spec?.theme;
  const screen = useMemo(() => spec?.screens.find((item) => item.id === screenId), [screenId, spec]);
  const collectionId = spec?.collections[0]?.id ?? "items";

  if (!spec || !screen) {
    return (
      <SafeAreaView style={styles.waiting}>
        <Text style={styles.waitingText}>Loading exported Summon app…</Text>
      </SafeAreaView>
    );
  }

  async function createSampleRecord() {
    const sample = { title: "New item", note: "Created in standalone export", score: 5, done: false };
    await saveRecord(appId, collectionId, sample);
    setRecords(await loadRecords(appId, collectionId));
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.header, { color: theme.text }]}>{screen.title ?? spec.metadata.name}</Text>
        {screen.components.map((component) => {
          if (component.type === "hero") {
            return (
              <View key={component.id} style={[styles.hero, { backgroundColor: theme.surface }]}>
                <Text style={styles.emoji}>{component.emoji ?? spec.metadata.emojiIcon}</Text>
                <Text style={[styles.heroTitle, { color: theme.text }]}>{component.title}</Text>
                {component.body && <Text style={{ color: theme.text }}>{component.body}</Text>}
              </View>
            );
          }
          if (component.type === "recordList") {
            return (
              <View key={component.id}>
                <Text style={[styles.section, { color: theme.text }]}>{component.title ?? "Records"}</Text>
                {records.map((record) => (
                  <View key={record.id} style={[styles.card, { backgroundColor: theme.surface }]}>
                    <Text style={{ color: theme.text, fontWeight: "700" }}>{String(record.data.title ?? record.id)}</Text>
                    <Text style={{ color: theme.text, opacity: 0.7 }}>{String(record.data.note ?? "")}</Text>
                  </View>
                ))}
              </View>
            );
          }
          if (component.type === "button" || component.type === "form") {
            return (
              <Pressable key={component.id} style={[styles.button, { backgroundColor: theme.primary }]} onPress={() => void createSampleRecord()}>
                <Text style={styles.buttonText}>{component.title ?? "Create record"}</Text>
              </Pressable>
            );
          }
          return (
            <View key={component.id} style={[styles.card, { backgroundColor: theme.surface }]}>
              <Text style={{ color: theme.text, fontWeight: "700" }}>{component.title ?? component.type}</Text>
              {component.body && <Text style={{ color: theme.text }}>{component.body}</Text>}
            </View>
          );
        })}
      </ScrollView>
      {spec.navigation.type === "tabs" && (
        <View style={[styles.tabs, { backgroundColor: theme.surface }]}>
          {(spec.navigation.tabs ?? []).map((tab) => (
            <Pressable key={tab.screenId} onPress={() => setScreenId(tab.screenId)} style={styles.tab}>
              <Text style={{ color: tab.screenId === screenId ? theme.primary : theme.text }}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#090a0e" },
  waitingText: { color: "#fff" },
  content: { padding: 20, gap: 12, paddingBottom: 100 },
  header: { fontSize: 24, fontWeight: "700", marginBottom: 8 },
  hero: { borderRadius: 18, padding: 18, gap: 8 },
  emoji: { fontSize: 28 },
  heroTitle: { fontSize: 22, fontWeight: "700" },
  section: { fontSize: 14, fontWeight: "700", marginBottom: 6 },
  card: { borderRadius: 14, padding: 14, marginBottom: 8 },
  button: { borderRadius: 12, padding: 14, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "700" },
  tabs: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", justifyContent: "space-around", paddingVertical: 14 }
});
