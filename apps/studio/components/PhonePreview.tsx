"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppAction, AppComponent, AppSpec } from "@summon/contracts";
import {
  canNavigateBack,
  nextNavigationStack,
  popNavigationStack,
  resolveBindingValue,
  resolveRecordTapAction,
  resolveScreen,
  resolveScreenId,
  stackAfterCreateRecord,
} from "@summon/contracts";
import { chartHeights, recordHeadline, recordMetric, recordSubtitle } from "@/lib/record-display";
import { heroForeground, listScreenForCollection } from "@/lib/spec-repair";
import type { AppRecord } from "@/lib/types";

type Props = {
  appId?: string;
  spec?: AppSpec;
  records?: AppRecord[];
  onRecords?: (records: AppRecord[]) => void;
  bare?: boolean;
};

function resolve(value: unknown, records: AppRecord[], fallback?: string) {
  return resolveBindingValue(value, records, fallback);
}

function copyText(value: unknown, records: AppRecord[], fallback?: string) {
  return String(resolve(value, records, fallback) ?? fallback ?? "");
}

export function PhonePreview({ appId, spec, records = [], onRecords, bare = false }: Props) {
  const [screenId, setScreenId] = useState<string>();
  const [navStack, setNavStack] = useState<string[]>([]);
  const [screenEpoch, setScreenEpoch] = useState(0);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [toast, setToast] = useState("");
  const [appeared, setAppeared] = useState(false);
  const currentId = spec ? resolveScreenId(spec, screenId) : undefined;
  const screen = spec && currentId ? resolveScreen(spec, screenId) : undefined;
  const radius = spec?.theme.radius === "round" ? 24 : spec?.theme.radius === "soft" ? 14 : 4;
  const style = spec?.theme;

  const actionMap = useMemo(() => new Map(spec?.actions.map((action) => [action.id, action])), [spec]);

  useEffect(() => {
    if (!spec) {
      setAppeared(false);
      return;
    }
    setScreenId(undefined);
    setNavStack([]);
    setForm({});
    setAppeared(false);
    const timer = window.setTimeout(() => setAppeared(true), 40);
    return () => window.clearTimeout(timer);
  }, [spec?.metadata.name, spec?.version]);

  useEffect(() => {
    setScreenEpoch((epoch) => epoch + 1);
  }, [currentId]);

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
    if (!action || !spec) return;
    if (action.type === "navigate" && action.target) {
      goToScreen(action.target);
      return;
    }
    if (action.type === "back") {
      goBack();
      return;
    }
    if (action.type === "showToast" || action.type === "mockIntegration") {
      setToast(action.label ?? "Done");
      setTimeout(() => setToast(""), 2200);
      return;
    }
    if (!appId) return;

    const response = await fetch(`/api/apps/${appId}/actions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload })
    });
    if (response.ok) {
      const data = await response.json();
      onRecords?.(data.records);
      setForm({});
      const label = action.label ?? "Saved";
      setToast(label);
      setTimeout(() => setToast(""), 1800);
      if (action.type === "createRecord" && action.collection) {
        const listScreen = listScreenForCollection(spec, action.collection);
        if (listScreen && listScreen !== currentId) {
          goToScreen(listScreen, { push: false, stack: stackAfterCreateRecord(spec) });
        }
      }
      return;
    }
    setToast("Could not save — try again");
    setTimeout(() => setToast(""), 2200);
  }

  function renderComponent(component: AppComponent) {
    if (!spec) return null;
    const collectionRecords = records.filter((record) => record.collection === component.collection);
    if (component.type === "hero") return (
      <div className="app-hero" style={{ background: `linear-gradient(140deg, ${style?.primary}, ${style?.accent})`, borderRadius: radius, color: style ? heroForeground(style) : "#0a0b0d" }}>
        <span>{component.emoji ?? spec.metadata.emojiIcon}</span>
        <strong>{component.title}</strong>
        <p>{copyText(component.body, records, component.emptyText)}</p>
      </div>
    );
    if (component.type === "text") return (
      <div className="app-copy">
        <strong>{component.title}</strong>
        <p>{copyText(component.body, records, component.emptyText)}</p>
      </div>
    );
    if (component.type === "stat") return (
      <div className="app-stat" style={{ background: style?.surface, borderRadius: radius }}>
        <span>{component.title}</span><strong style={{ color: style?.primary }}>{String(resolve(component.value, records))}</strong>
      </div>
    );
    if (component.type === "card") return (
      <div className="app-card app-card-elevated" style={{ background: style?.surface, borderRadius: radius, borderLeft: `3px solid ${style?.accent}` }}>
        <strong>{component.title}</strong><p>{copyText(component.body, records, component.emptyText)}</p>
      </div>
    );
    if (component.type === "emptyState") return (
      <div className="app-empty" style={{ background: style?.surface, borderRadius: radius }}>
        <span>{component.emoji ?? "○"}</span>
        <strong>{component.title ?? "Nothing here yet"}</strong>
        <p>{copyText(component.emptyText ?? component.body, records, "Add your first entry to get started.")}</p>
      </div>
    );
    if (component.type === "aiResult") return (
      <div className="app-ai" style={{ background: style?.surface, borderRadius: radius, borderColor: style?.primary }}>
        <span className="app-ai-label">Next up</span>
        <strong>{component.title}</strong>
        <p>{copyText(component.body, records, component.emptyText ?? "All clear for now.")}</p>
      </div>
    );
    if (component.type === "recordList" || component.type === "timeline") return (
      <div className="app-list">
        {component.title && <h3>{component.title}</h3>}
        {collectionRecords.length === 0 && <p className="empty">{component.emptyText}</p>}
        {collectionRecords.map((record, index) => {
          const metric = recordMetric(spec, component.collection, record.data);
          return (
            <button
              key={record.id}
              className="record-card"
              style={{ background: style?.surface, borderRadius: radius, animationDelay: `${index * 45}ms` }}
              onClick={() => {
                const tapAction = resolveRecordTapAction(spec, component.collection);
                if (tapAction) void run(tapAction, { recordId: record.id });
              }}
            >
              <strong>{recordHeadline(spec, component.collection, record.data)}</strong>
              <span>{recordSubtitle(spec, component.collection, record.data)}</span>
              {metric && <b style={{ color: style?.primary }}>{metric}</b>}
            </button>
          );
        })}
      </div>
    );
    if (component.type === "form") {
      const collection = spec.collections.find((item) => item.id === component.collection);
      const action = actionMap.get(component.actionId ?? "");
      return (
        <div className="app-form">
          {collection?.fields.filter((field) => component.fields?.includes(field.id)).map((field) => (
            <label key={field.id}>
              <span>{field.label}</span>
              <input
                style={{ background: style?.surface, borderRadius: radius / 2, color: style?.text, borderColor: `${style?.text}22` }}
                type={field.type === "number" ? "number" : "text"}
                placeholder={field.placeholder ?? field.label}
                value={String(form[field.id] ?? "")}
                onChange={(event) => setForm((current) => ({ ...current, [field.id]: field.type === "number" ? Number(event.target.value) : event.target.value }))}
              />
            </label>
          ))}
          <button className="app-primary" style={{ borderRadius: radius }} onClick={() => void run(action, form)}>
            {action?.label ?? component.title ?? "Submit"}
          </button>
        </div>
      );
    }
    if (component.type === "progress") return (
      <div className="app-card app-card-elevated" style={{ background: style?.surface, borderRadius: radius }}>
        <strong>{component.title}</strong>
        <div className="progress"><i style={{ width: `${Number(component.value ?? 60)}%`, background: style?.primary }} /></div>
      </div>
    );
    if (component.type === "barChart") {
      const heights = chartHeights(records, component.collection);
      return (
        <div className="app-card app-card-elevated" style={{ background: style?.surface, borderRadius: radius }}>
          <strong>{component.title}</strong>
          <div className="bars">{heights.map((height, index) => <i key={index} style={{ height, background: index === heights.length - 1 ? style?.accent : style?.primary, animationDelay: `${index * 60}ms` }} />)}</div>
        </div>
      );
    }
    if (component.type === "button") return (
      <button className="app-primary app-secondary-cta" style={{ borderRadius: radius }} onClick={() => void run(actionMap.get(component.actionId ?? ""))}>
        {component.title ?? actionMap.get(component.actionId ?? "")?.label}
      </button>
    );
    return (
      <div className="app-card" style={{ background: style?.surface, borderRadius: radius }}>
        <strong>{component.title}</strong><p>{copyText(component.body ?? component.emptyText, records, component.emptyText)}</p>
      </div>
    );
  }

  if (!spec) {
    const waiting = (
      <div className="phone-screen idle-screen">
        <div className="idle-flow idle-flow-a" />
        <div className="idle-flow idle-flow-b" />
        <div className="idle-grid" aria-hidden />
        <div className="idle-content">
          <div className="idle-ring" />
          <p className="idle-label">Preview</p>
          <h2>Your app appears here</h2>
          <p className="idle-hint">Start with a description on the left.</p>
        </div>
      </div>
    );
    return bare ? waiting : <div className="phone-shell phone-float">{waiting}</div>;
  }

  const tabIndex = spec.navigation.tabs?.findIndex((tab) => tab.screenId === currentId) ?? 0;
  const tabCount = spec.navigation.tabs?.length ?? 0;
  const showHeaderBack = canNavigateBack(spec, currentId, navStack);

  const appScreen = (
    <div
      className={`phone-screen app-live radius-${spec.theme.radius} ${appeared ? "app-appeared" : ""}`}
      style={{
        background: style?.background,
        color: style?.text,
        ["--app-primary" as string]: style?.primary,
        ["--app-accent" as string]: style?.accent,
        ["--app-surface" as string]: style?.surface,
        ["--app-btn-text" as string]: style?.mode === "dark" ? style.text : "#0c0d12"
      }}
    >
      <div className="phone-status"><span>9:41</span><span>● ● ●</span></div>
      <header className="app-header">
        {showHeaderBack ? (
          <button type="button" className="app-header-back" onClick={goBack} aria-label="Go back">
            ←
          </button>
        ) : (
          <span className="app-header-icon">{spec.metadata.emojiIcon}</span>
        )}
        <strong>{screen?.title ?? spec.metadata.name}</strong>
      </header>
      <main key={screenEpoch} className="app-content app-screen-flow">
        {screen?.components.map((component, index) => (
          <div key={component.id} className="app-block" style={{ animationDelay: `${index * 55}ms` }}>
            {renderComponent(component)}
          </div>
        ))}
      </main>
      {spec.navigation.tabs && (
        <nav className="app-tabs" style={{ background: style?.surface }}>
          {tabCount > 0 && (
            <i
              className="tab-indicator"
              style={{
                width: `${100 / tabCount}%`,
                transform: `translateX(${tabIndex * 100}%)`,
                background: `color-mix(in srgb, ${style?.primary} 22%, transparent)`
              }}
            />
          )}
          {spec.navigation.tabs.map((tab) => (
            <button
              key={tab.screenId}
              type="button"
              className={tab.screenId === currentId ? "tab-active" : ""}
              style={{ color: tab.screenId === currentId ? style?.primary : style?.text }}
              onClick={() => {
                setNavStack([]);
                goToScreen(tab.screenId, { push: false });
              }}
            >
              <span>{tab.icon}</span><small>{tab.label}</small>
            </button>
          ))}
        </nav>
      )}
      {toast && <div className="app-toast app-toast-in">{toast}</div>}
    </div>
  );

  if (bare) return appScreen;
  return <div className="phone-shell phone-float">{appScreen}</div>;
}
