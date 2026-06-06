import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { AppAction, AppComponent, AppSpec } from "@summon/contracts";

type AppRecord = { id: string; collection: string; data: Record<string, unknown> };
type LivePayload = { status: "waiting" | "ready"; appId?: string; version?: number; spec?: AppSpec; records?: AppRecord[] };

const baseUrl = process.env.EXPO_PUBLIC_STUDIO_URL ?? "http://localhost:3000";
const sessionKey = process.env.EXPO_PUBLIC_SESSION_KEY ?? "stage";

function resolve(value: unknown, records: AppRecord[]) {
  if (typeof value !== "string") return value;
  return value.replace(/\{\{collections\.([^.]+)\.count\}\}/g, (_, collection) =>
    String(records.filter((record) => record.collection === collection).length)
  );
}

export default function App() {
  const [live, setLive] = useState<LivePayload>({ status: "waiting" });
  const [screenId, setScreenId] = useState<string>();
  const [form, setForm] = useState<Record<string, unknown>>({});
  const rendered = useRef<number | undefined>(undefined);
  const spec = live.spec;
  const records = live.records ?? [];
  const currentId = screenId ?? spec?.navigation.initialScreenId;
  const screen = spec?.screens.find((candidate) => candidate.id === currentId);
  const actions = useMemo(() => new Map(spec?.actions.map((action) => [action.id, action])), [spec]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(`${baseUrl}/api/live/${sessionKey}`);
        const payload = await response.json() as LivePayload;
        if (active && payload.status === "ready") setLive(payload);
      } catch {
        // Keep the last valid app alive during transient network failure.
      }
    };
    void load();
    const timer = setInterval(load, 750);
    return () => { active = false; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!live.appId || !live.version || rendered.current === live.version) return;
    rendered.current = live.version;
    void fetch(`${baseUrl}/api/apps/${live.appId}/rendered`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: live.version })
    });
  }, [live.appId, live.version]);

  async function run(action?: AppAction, payload: Record<string, unknown> = {}) {
    if (!action || !live.appId) return;
    if (action.type === "navigate" && action.target) return setScreenId(action.target);
    if (action.type === "back") return setScreenId(spec?.navigation.initialScreenId);
    const response = await fetch(`${baseUrl}/api/apps/${live.appId}/actions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload })
    });
    if (response.ok) {
      const data = await response.json();
      setLive((current) => ({ ...current, records: data.records }));
      setForm({});
    }
  }

  if (!spec) {
    return (
      <SafeAreaView style={styles.waiting}>
        <StatusBar style="light" />
        <View style={styles.orb}><Text style={styles.orbText}>S</Text></View>
        <Text style={styles.waitingTitle}>What should I become?</Text>
        <Text style={styles.waitingBody}>Listening for the next app...</Text>
        <ActivityIndicator color="#B9FF66" style={{ marginTop: 18 }} />
      </SafeAreaView>
    );
  }

  const theme = spec.theme;
  const appSpec = spec;
  const radius = theme.radius === "round" ? 24 : theme.radius === "soft" ? 14 : 4;

  function component(item: AppComponent) {
    const collectionRecords = records.filter((record) => record.collection === item.collection);
    if (item.type === "hero") return (
      <View style={[styles.hero, { backgroundColor: theme.primary, borderRadius: radius }]}>
        <Text style={styles.heroEmoji}>{item.emoji}</Text><Text style={styles.heroTitle}>{item.title}</Text><Text style={styles.heroBody}>{item.body}</Text>
      </View>
    );
    if (item.type === "text") return <View style={styles.copy}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><Text style={[styles.body, { color: theme.text }]}>{item.body}</Text></View>;
    if (item.type === "stat") return <View style={[styles.stat, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.label, { color: theme.text }]}>{item.title}</Text><Text style={[styles.statValue, { color: theme.primary }]}>{String(resolve(item.value, records))}</Text></View>;
    if (item.type === "recordList" || item.type === "timeline") return (
      <View style={styles.list}>
        {!!item.title && <Text style={[styles.listTitle, { color: theme.text }]}>{item.title}</Text>}
        {!collectionRecords.length && <Text style={[styles.body, { color: theme.text }]}>{item.emptyText}</Text>}
        {collectionRecords.map((record) => (
          <Pressable key={record.id} style={[styles.record, { backgroundColor: theme.surface, borderRadius: radius }]} onPress={() => void run(appSpec.actions.find((action) => action.type === "toggleField" && action.collection === item.collection), { recordId: record.id })}>
            <Text style={[styles.recordTitle, { color: theme.text }]}>{String(record.data.title ?? record.data.name ?? "Untitled")}</Text>
            <Text style={[styles.recordNote, { color: theme.text }]}>{String(record.data.note ?? record.data.mood ?? "")}</Text>
          </Pressable>
        ))}
      </View>
    );
    if (item.type === "form") {
      const collection = appSpec.collections.find((entry) => entry.id === item.collection);
      return (
        <View style={styles.form}>
          {collection?.fields.filter((field) => item.fields?.includes(field.id)).map((field) => (
            <View key={field.id} style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>{field.label}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderRadius: radius / 2 }]}
                placeholder={field.placeholder}
                placeholderTextColor={`${theme.text}66`}
                keyboardType={field.type === "number" ? "numeric" : "default"}
                value={String(form[field.id] ?? "")}
                onChangeText={(value) => setForm((current) => ({ ...current, [field.id]: field.type === "number" ? Number(value) : value }))}
              />
            </View>
          ))}
          <Pressable style={[styles.primary, { backgroundColor: theme.primary, borderRadius: radius }]} onPress={() => void run(actions.get(item.actionId ?? ""), form)}>
            <Text style={styles.primaryText}>{actions.get(item.actionId ?? "")?.label ?? "Create"}</Text>
          </Pressable>
        </View>
      );
    }
    if (item.type === "progress") return <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><View style={styles.progress}><View style={{ backgroundColor: theme.primary, width: `${Number(item.value ?? 60)}%`, height: "100%", borderRadius: 10 }} /></View></View>;
    if (item.type === "barChart") return <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><View style={styles.bars}>{[38, 72, 52, 88, 64].map((height, index) => <View key={index} style={{ flex: 1, height, borderRadius: 8, backgroundColor: index === 3 ? theme.accent : theme.primary }} />)}</View></View>;
    return <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title ?? "Ready"}</Text><Text style={[styles.body, { color: theme.text }]}>{item.body ?? item.emptyText}</Text></View>;
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}><Text style={styles.headerEmoji}>{spec.metadata.emojiIcon}</Text><Text style={[styles.headerTitle, { color: theme.text }]}>{screen?.title}</Text></View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>{screen?.components.map((item) => <View key={item.id} style={styles.block}>{component(item)}</View>)}</ScrollView>
      {spec.navigation.tabs && <View style={[styles.tabs, { backgroundColor: theme.surface }]}>{spec.navigation.tabs.map((tab) => <Pressable key={tab.screenId} style={styles.tab} onPress={() => setScreenId(tab.screenId)}><Text style={styles.tabIcon}>{tab.icon}</Text><Text style={{ color: tab.screenId === currentId ? theme.primary : theme.text, fontSize: 10 }}>{tab.label}</Text></Pressable>)}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  waiting: { flex: 1, backgroundColor: "#08090D", alignItems: "center", justifyContent: "center" },
  orb: { width: 90, height: 90, borderRadius: 28, backgroundColor: "#B9FF66", alignItems: "center", justifyContent: "center", marginBottom: 18 },
  orbText: { color: "#08090D", fontSize: 38, fontWeight: "800" },
  waitingTitle: { color: "white", fontSize: 22, fontWeight: "700" },
  waitingBody: { color: "#747B8D", marginTop: 7 },
  header: { height: 48, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 9 },
  headerEmoji: { fontSize: 23 },
  headerTitle: { fontSize: 19, fontWeight: "700" },
  scroll: { flex: 1 },
  content: { padding: 14, paddingBottom: 100 },
  block: { marginBottom: 12 },
  hero: { padding: 20, gap: 4 },
  heroEmoji: { fontSize: 32 },
  heroTitle: { color: "#08090D", fontSize: 26, fontWeight: "800", letterSpacing: -1 },
  heroBody: { color: "#08090D", opacity: .7, lineHeight: 19 },
  copy: { paddingHorizontal: 3, gap: 4 },
  heading: { fontSize: 15, fontWeight: "700" },
  body: { opacity: .62, lineHeight: 19 },
  stat: { padding: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statValue: { fontSize: 30, fontWeight: "800" },
  label: { fontSize: 12, opacity: .62 },
  list: { gap: 7 },
  listTitle: { fontSize: 11, opacity: .55, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  record: { padding: 15, gap: 3 },
  recordTitle: { fontWeight: "700", fontSize: 15 },
  recordNote: { opacity: .52, fontSize: 12 },
  form: { gap: 12 },
  inputGroup: { gap: 5 },
  input: { padding: 14, fontSize: 14 },
  primary: { padding: 15, alignItems: "center" },
  primaryText: { color: "#08090D", fontWeight: "800" },
  card: { padding: 16, gap: 13 },
  progress: { height: 8, borderRadius: 10, backgroundColor: "rgba(127,127,127,.2)", overflow: "hidden" },
  bars: { height: 120, flexDirection: "row", alignItems: "flex-end", gap: 9 },
  tabs: { height: 76, flexDirection: "row", justifyContent: "space-around", paddingTop: 10 },
  tab: { alignItems: "center", gap: 3, minWidth: 60 },
  tabIcon: { fontSize: 20 }
});
