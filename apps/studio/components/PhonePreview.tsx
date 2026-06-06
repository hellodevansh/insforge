"use client";

import { useMemo, useState } from "react";
import type { AppAction, AppComponent, AppSpec } from "@summon/contracts";
import type { AppRecord } from "@/lib/types";

type Props = {
  appId?: string;
  spec?: AppSpec;
  records?: AppRecord[];
  onRecords?: (records: AppRecord[]) => void;
  bare?: boolean;
};

function resolve(value: unknown, records: AppRecord[]) {
  if (typeof value !== "string") return value;
  return value.replace(/\{\{collections\.([^.]+)\.count\}\}/g, (_, collection) =>
    String(records.filter((record) => record.collection === collection).length)
  );
}

export function PhonePreview({ appId, spec, records = [], onRecords, bare = false }: Props) {
  const [screenId, setScreenId] = useState<string>();
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [toast, setToast] = useState("");
  const currentId = screenId ?? spec?.navigation.initialScreenId;
  const screen = spec?.screens.find((candidate) => candidate.id === currentId);
  const radius = spec?.theme.radius === "round" ? 24 : spec?.theme.radius === "soft" ? 14 : 4;
  const style = spec?.theme;

  const actionMap = useMemo(() => new Map(spec?.actions.map((action) => [action.id, action])), [spec]);

  async function run(action?: AppAction, payload: Record<string, unknown> = {}) {
    if (!action) return;
    if (action.type === "navigate" && action.target) {
      setScreenId(action.target);
      return;
    }
    if (action.type === "back") return setScreenId(spec?.navigation.initialScreenId);
    if (action.type === "showToast" || action.type === "mockIntegration") {
      setToast(action.label ?? "Done");
      setTimeout(() => setToast(""), 2200);
      return;
    }
    if (appId) {
      const response = await fetch(`/api/apps/${appId}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload })
      });
      if (response.ok) {
        const data = await response.json();
        onRecords?.(data.records);
        setForm({});
        setToast(action.label ? `${action.label} complete` : "Done");
        setTimeout(() => setToast(""), 1800);
      }
    }
  }

  function renderComponent(component: AppComponent) {
    if (!spec) return null;
    const collectionRecords = records.filter((record) => record.collection === component.collection);
    if (component.type === "hero") return (
      <div className="app-hero" style={{ background: `linear-gradient(140deg, ${style?.primary}, ${style?.accent})`, borderRadius: radius }}>
        <span>{component.emoji}</span>
        <strong>{component.title}</strong>
        <p>{component.body}</p>
      </div>
    );
    if (component.type === "text") return <div className="app-copy"><strong>{component.title}</strong><p>{component.body}</p></div>;
    if (component.type === "stat") return (
      <div className="app-stat" style={{ background: style?.surface, borderRadius: radius }}>
        <span>{component.title}</span><strong style={{ color: style?.primary }}>{String(resolve(component.value, records))}</strong>
      </div>
    );
    if (component.type === "card") return <div className="app-card" style={{ background: style?.surface, borderRadius: radius }}><strong>{component.title}</strong><p>{component.body}</p></div>;
    if (component.type === "recordList" || component.type === "timeline") return (
      <div className="app-list">
        {component.title && <h3>{component.title}</h3>}
        {collectionRecords.length === 0 && <p className="empty">{component.emptyText}</p>}
        {collectionRecords.map((record) => (
          <button key={record.id} className="record-card" style={{ background: style?.surface, borderRadius: radius }} onClick={() => {
            const toggle = spec.actions.find((action) => action.type === "toggleField" && action.collection === component.collection);
            void run(toggle, { recordId: record.id });
          }}>
            <strong>{String(record.data.title ?? record.data.name ?? "Untitled")}</strong>
            <span>{String(record.data.note ?? record.data.mood ?? "")}</span>
            {typeof record.data.score === "number" && <b style={{ color: style?.primary }}>{record.data.score}</b>}
          </button>
        ))}
      </div>
    );
    if (component.type === "form") {
      const collection = spec.collections.find((item) => item.id === component.collection);
      return (
        <div className="app-form">
          {collection?.fields.filter((field) => component.fields?.includes(field.id)).map((field) => (
            <label key={field.id}>
              <span>{field.label}</span>
              <input
                style={{ background: style?.surface, borderRadius: radius / 2, color: style?.text }}
                type={field.type === "number" ? "number" : "text"}
                placeholder={field.placeholder}
                value={String(form[field.id] ?? "")}
                onChange={(event) => setForm((current) => ({ ...current, [field.id]: field.type === "number" ? Number(event.target.value) : event.target.value }))}
              />
            </label>
          ))}
          <button className="app-primary" style={{ background: style?.primary, borderRadius: radius }} onClick={() => void run(actionMap.get(component.actionId ?? ""), form)}>
            {actionMap.get(component.actionId ?? "")?.label ?? "Create"}
          </button>
        </div>
      );
    }
    if (component.type === "progress") return (
      <div className="app-card" style={{ background: style?.surface, borderRadius: radius }}>
        <strong>{component.title}</strong>
        <div className="progress"><i style={{ width: `${Number(component.value ?? 60)}%`, background: style?.primary }} /></div>
      </div>
    );
    if (component.type === "barChart") return (
      <div className="app-card" style={{ background: style?.surface, borderRadius: radius }}>
        <strong>{component.title}</strong>
        <div className="bars">{[38, 72, 52, 88, 64].map((height, index) => <i key={index} style={{ height, background: index === 3 ? style?.accent : style?.primary }} />)}</div>
      </div>
    );
    if (component.type === "button") return <button className="app-primary" style={{ background: style?.primary, borderRadius: radius }} onClick={() => void run(actionMap.get(component.actionId ?? ""))}>{component.title}</button>;
    return <div className="app-card" style={{ background: style?.surface, borderRadius: radius }}><strong>{component.title ?? "Ready"}</strong><p>{component.body ?? component.emptyText}</p></div>;
  }

  if (!spec) {
    const waiting = (
      <div className="phone-screen waiting-screen">
        <div className="summon-orb">S</div>
        <strong>What should I become?</strong>
        <span>Your app will appear here.</span>
      </div>
    );
    return bare ? waiting : (
      <div className="phone-shell">
        {waiting}
      </div>
    );
  }

  const appScreen = (
    <div className="phone-screen" style={{ background: style?.background, color: style?.text }}>
        <div className="phone-status"><span>9:41</span><span>● ● ●</span></div>
        <header className="app-header"><span>{spec.metadata.emojiIcon}</span><strong>{screen?.title}</strong></header>
        <main className="app-content">{screen?.components.map((component) => <div key={component.id}>{renderComponent(component)}</div>)}</main>
        {spec.navigation.tabs && (
          <nav className="app-tabs" style={{ background: style?.surface }}>
            {spec.navigation.tabs.map((tab) => (
              <button key={tab.screenId} style={{ color: tab.screenId === currentId ? style?.primary : style?.text }} onClick={() => setScreenId(tab.screenId)}>
                <span>{tab.icon}</span><small>{tab.label}</small>
              </button>
            ))}
          </nav>
        )}
        {toast && <div className="app-toast">{toast}</div>}
      </div>
  );

  if (bare) return appScreen;
  return (
    <div className="phone-shell">
      {appScreen}
    </div>
  );
}
