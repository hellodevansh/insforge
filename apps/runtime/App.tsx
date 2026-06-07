import { useEffect, useMemo, useRef, useState } from "react";
import {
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
import {
  canNavigateBack,
  listScreenForCollection,
  nextNavigationStack,
  popNavigationStack,
  resolveBindingValue,
  resolveRecordTapAction,
  resolveScreen,
  resolveScreenId,
  stackAfterCreateRecord
} from "@summon/contracts";

type AppRecord = { id: string; collection: string; data: Record<string, unknown> };
type LivePayload = { status: "waiting" | "ready"; appId?: string; version?: number; spec?: AppSpec; records?: AppRecord[] };

const baseUrl = process.env.EXPO_PUBLIC_STUDIO_URL ?? "http://localhost:3000";
const sessionKey = process.env.EXPO_PUBLIC_SESSION_KEY ?? "stage";

function resolve(value: unknown, records: AppRecord[], fallback?: string) {
  return resolveBindingValue(value, records, fallback);
}

function copyText(value: unknown, records: AppRecord[], fallback?: string) {
  return String(resolve(value, records, fallback) ?? fallback ?? "");
}

function recordHeadline(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  if (!collectionId) return String(data.title ?? data.name ?? Object.values(data)[0] ?? "Entry");
  const collection = spec.collections.find((item) => item.id === collectionId);
  const primary = collection?.fields[0]?.id;
  return String(primary ? data[primary] : data.title ?? data.name ?? "Entry");
}

function recordSubtitle(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  if (!collectionId) return String(data.note ?? data.body ?? "");
  const collection = spec.collections.find((item) => item.id === collectionId);
  const secondary = collection?.fields[1]?.id;
  return String(secondary ? data[secondary] : data.note ?? data.body ?? "");
}

function recordMetric(spec: AppSpec, collectionId: string | undefined, data: Record<string, unknown>) {
  const collection = spec.collections.find((item) => item.id === collectionId);
  const numeric = collection?.fields.find((field) => field.type === "number");
  if (numeric && data[numeric.id] !== undefined) return String(data[numeric.id]);
  return "";
}

function chartHeights(records: AppRecord[], collectionId: string | undefined) {
  const values = records
    .filter((record) => record.collection === collectionId)
    .map((record) => {
      const n = Object.values(record.data).find((value) => typeof value === "number");
      return typeof n === "number" ? n : 1;
    });
  if (!values.length) return [24, 40, 32, 56, 28];
  const max = Math.max(...values, 1);
  return values.slice(0, 5).map((value) => Math.round(24 + (value / max) * 64));
}

export default function App() {
  const [live, setLive] = useState<LivePayload>({ status: "waiting" });
  const [screenId, setScreenId] = useState<string>();
  const [navStack, setNavStack] = useState<string[]>([]);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const rendered = useRef<number | undefined>(undefined);
  const spec = live.spec;
  const records = live.records ?? [];
  const currentId = spec ? resolveScreenId(spec, screenId) : undefined;
  const screen = spec && currentId ? resolveScreen(spec, screenId) : undefined;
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
    if (!live.version) return;
    setScreenId(undefined);
    setNavStack([]);
    setForm({});
  }, [live.version]);

  useEffect(() => {
    if (!live.appId || !live.version || rendered.current === live.version) return;
    rendered.current = live.version;
    void fetch(`${baseUrl}/api/apps/${live.appId}/rendered`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: live.version })
    });
  }, [live.appId, live.version]);

  function goToScreen(next: string | undefined, options: { push?: boolean; stack?: string[] } = {}) {
    if (!spec || !next) return;
    const resolved = resolveScreenId(spec, next);
    if (options.stack) {
      setNavStack(options.stack);
    } else if (options.push !== false && currentId && resolved !== currentId) {
      setNavStack(nextNavigationStack(spec, navStack, currentId, resolved));
    }
    setScreenId(resolved);
  }

  function goBack() {
    if (!spec) return;
    const { stack, target } = popNavigationStack(navStack);
    setNavStack(stack);
    setScreenId(target ?? spec.navigation.initialScreenId);
  }

  async function run(action?: AppAction, payload: Record<string, unknown> = {}) {
    if (!action || !live.appId || !spec) return;
    if (action.type === "navigate" && action.target) {
      goToScreen(action.target);
      return;
    }
    if (action.type === "back") {
      goBack();
      return;
    }
    const response = await fetch(`${baseUrl}/api/apps/${live.appId}/actions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload })
    });
    if (response.ok) {
      const data = await response.json();
      setLive((current) => ({ ...current, records: data.records }));
      setForm({});
      if (action.type === "createRecord" && action.collection) {
        const listScreen = listScreenForCollection(spec, action.collection);
        if (listScreen && listScreen !== currentId) {
          goToScreen(listScreen, { push: false, stack: stackAfterCreateRecord(spec) });
        }
      }
    }
  }

  if (!spec) {
    return (
      <SafeAreaView style={styles.idleRoot}>
        <StatusBar style="light" />
        <View style={styles.idleGrid} />
        <View style={styles.idleContent}>
          <Text style={styles.idleLabel}>Blank canvas</Text>
          <Text style={styles.idleTitle}>Nothing here yet</Text>
          <Text style={styles.idleHint}>Describe an app in Summon and it will open here — empty, ready for you.</Text>
        </View>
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
        <Text style={styles.heroEmoji}>{item.emoji ?? appSpec.metadata.emojiIcon}</Text>
        <Text style={styles.heroTitle}>{item.title}</Text>
        <Text style={styles.heroBody}>{copyText(item.body, records, item.emptyText)}</Text>
      </View>
    );
    if (item.type === "text") return <View style={styles.copy}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><Text style={[styles.body, { color: theme.text }]}>{copyText(item.body, records, item.emptyText)}</Text></View>;
    if (item.type === "stat") return <View style={[styles.stat, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.label, { color: theme.text }]}>{item.title}</Text><Text style={[styles.statValue, { color: theme.primary }]}>{String(resolve(item.value, records))}</Text></View>;
    if (item.type === "card") return <View style={[styles.card, styles.cardElevated, { backgroundColor: theme.surface, borderRadius: radius, borderLeftColor: theme.accent }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><Text style={[styles.body, { color: theme.text }]}>{copyText(item.body, records, item.emptyText)}</Text></View>;
    if (item.type === "emptyState") return (
      <View style={[styles.empty, { backgroundColor: theme.surface, borderRadius: radius }]}>
        <Text style={styles.emptyEmoji}>{item.emoji ?? "○"}</Text>
        <Text style={[styles.heading, { color: theme.text }]}>{item.title ?? "Nothing here yet"}</Text>
        <Text style={[styles.body, { color: theme.text }]}>{copyText(item.emptyText ?? item.body, records, "Add your first entry to get started.")}</Text>
      </View>
    );
    if (item.type === "aiResult") return (
      <View style={[styles.aiCard, { backgroundColor: theme.surface, borderRadius: radius, borderColor: theme.primary }]}>
        <Text style={[styles.aiLabel, { color: theme.text }]}>Next up</Text>
        <Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text>
        <Text style={[styles.body, { color: theme.text }]}>{copyText(item.body, records, item.emptyText ?? "All clear for now.")}</Text>
      </View>
    );
    if (item.type === "recordList" || item.type === "timeline") return (
      <View style={styles.list}>
        {!!item.title && <Text style={[styles.listTitle, { color: theme.text }]}>{item.title}</Text>}
        {!collectionRecords.length && <Text style={[styles.body, { color: theme.text }]}>{item.emptyText}</Text>}
        {collectionRecords.map((record) => {
          const metric = recordMetric(appSpec, item.collection, record.data);
          return (
            <Pressable key={record.id} style={[styles.record, { backgroundColor: theme.surface, borderRadius: radius }]} onPress={() => void run(resolveRecordTapAction(appSpec, item.collection), { recordId: record.id })}>
              <View style={styles.recordRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recordTitle, { color: theme.text }]}>{recordHeadline(appSpec, item.collection, record.data)}</Text>
                  <Text style={[styles.recordNote, { color: theme.text }]}>{recordSubtitle(appSpec, item.collection, record.data)}</Text>
                </View>
                {!!metric && <Text style={[styles.recordMetric, { color: theme.primary }]}>{metric}</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
    );
    if (item.type === "form") {
      const collection = appSpec.collections.find((entry) => entry.id === item.collection);
      const action = actions.get(item.actionId ?? "");
      return (
        <View style={styles.form}>
          {collection?.fields.filter((field) => item.fields?.includes(field.id)).map((field) => (
            <View key={field.id} style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>{field.label}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, color: theme.text, borderRadius: radius / 2 }]}
                placeholder={field.placeholder ?? field.label}
                placeholderTextColor={`${theme.text}66`}
                keyboardType={field.type === "number" ? "numeric" : "default"}
                value={String(form[field.id] ?? "")}
                onChangeText={(value) => setForm((current) => ({ ...current, [field.id]: field.type === "number" ? Number(value) : value }))}
              />
            </View>
          ))}
          <Pressable style={[styles.primary, { backgroundColor: theme.primary, borderRadius: radius }]} onPress={() => void run(action, form)}>
            <Text style={styles.primaryText}>{action?.label ?? item.title ?? "Submit"}</Text>
          </Pressable>
        </View>
      );
    }
    if (item.type === "progress") return <View style={[styles.card, styles.cardElevated, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><View style={styles.progress}><View style={{ backgroundColor: theme.primary, width: `${Number(item.value ?? 60)}%`, height: "100%", borderRadius: 10 }} /></View></View>;
    if (item.type === "barChart") {
      const heights = chartHeights(records, item.collection);
      return (
        <View style={[styles.card, styles.cardElevated, { backgroundColor: theme.surface, borderRadius: radius }]}>
          <Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text>
          <View style={styles.bars}>{heights.map((height, index) => <View key={index} style={{ flex: 1, height, borderRadius: 8, backgroundColor: index === heights.length - 1 ? theme.accent : theme.primary }} />)}</View>
        </View>
      );
    }
    if (item.type === "button") {
      const action = actions.get(item.actionId ?? "");
      return (
        <Pressable style={[styles.primary, { backgroundColor: theme.primary, borderRadius: radius }]} onPress={() => void run(action)}>
          <Text style={styles.primaryText}>{item.title ?? action?.label}</Text>
        </Pressable>
      );
    }
    return <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius }]}><Text style={[styles.heading, { color: theme.text }]}>{item.title}</Text><Text style={[styles.body, { color: theme.text }]}>{copyText(item.body ?? item.emptyText, records, item.emptyText)}</Text></View>;
  }

  const showHeaderBack = canNavigateBack(spec, currentId, navStack);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        {showHeaderBack ? (
          <Pressable style={styles.headerBack} onPress={goBack} accessibilityLabel="Go back">
            <Text style={[styles.headerBackText, { color: theme.primary }]}>←</Text>
          </Pressable>
        ) : (
          <Text style={styles.headerEmoji}>{spec.metadata.emojiIcon}</Text>
        )}
        <Text style={[styles.headerTitle, { color: theme.text }]}>{screen?.title ?? spec.metadata.name}</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>{screen?.components.map((item) => <View key={item.id} style={styles.block}>{component(item)}</View>)}</ScrollView>
      {spec.navigation.tabs && <View style={[styles.tabs, { backgroundColor: theme.surface }]}>{spec.navigation.tabs.map((tab) => <Pressable key={tab.screenId} style={styles.tab} onPress={() => { setNavStack([]); goToScreen(tab.screenId, { push: false }); }}><Text style={styles.tabIcon}>{tab.icon}</Text><Text style={{ color: tab.screenId === currentId ? theme.primary : theme.text, fontSize: 10 }}>{tab.label}</Text></Pressable>)}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  waiting: { flex: 1, backgroundColor: "#08090D", alignItems: "center", justifyContent: "center" },
  idleRoot: { flex: 1, backgroundColor: "#111318", alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  idleGrid: {
    position: "absolute",
    inset: 0,
    opacity: 0.35,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.04)"
  },
  idleContent: { alignItems: "center", gap: 10, maxWidth: 280 },
  idleLabel: { color: "#7B8194", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", fontWeight: "700" },
  idleTitle: { color: "#ECEEF4", fontSize: 24, fontWeight: "700", letterSpacing: -0.5, textAlign: "center" },
  idleHint: { color: "#636878", fontSize: 14, lineHeight: 21, textAlign: "center" },
  header: { height: 48, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", gap: 9 },
  headerEmoji: { fontSize: 23 },
  headerBack: { width: 32, height: 32, alignItems: "center", justifyContent: "center", marginRight: -4 },
  headerBackText: { fontSize: 22, fontWeight: "700" },
  headerTitle: { fontSize: 19, fontWeight: "700", flex: 1 },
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
  record: { padding: 15 },
  recordRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  recordTitle: { fontWeight: "700", fontSize: 15 },
  recordNote: { opacity: .52, fontSize: 12 },
  recordMetric: { fontWeight: "800", fontSize: 16 },
  form: { gap: 12 },
  inputGroup: { gap: 5 },
  input: { padding: 14, fontSize: 14 },
  primary: { padding: 15, alignItems: "center" },
  primaryText: { color: "#08090D", fontWeight: "800" },
  card: { padding: 16, gap: 13 },
  cardElevated: { shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  empty: { padding: 22, alignItems: "center", gap: 6 },
  emptyEmoji: { fontSize: 24, opacity: 0.5 },
  aiCard: { padding: 16, gap: 6, borderWidth: 1 },
  aiLabel: { fontSize: 10, letterSpacing: 1.4, textTransform: "uppercase", opacity: 0.55 },
  progress: { height: 8, borderRadius: 10, backgroundColor: "rgba(127,127,127,.2)", overflow: "hidden" },
  bars: { height: 120, flexDirection: "row", alignItems: "flex-end", gap: 9 },
  tabs: { height: 76, flexDirection: "row", justifyContent: "space-around", paddingTop: 10 },
  tab: { alignItems: "center", gap: 3, minWidth: 60 },
  tabIcon: { fontSize: 20 }
});
