import { Hero, RecordList, Stat, TurnBanner } from "../components/ui";
import { appSpec } from "../spec";
import type { AppStore } from "../store";

const screen = appSpec.screens.find((item) => item.id === "home")!;
const hero = screen.components.find((item) => item.type === "hero")!;
const stat = screen.components.find((item) => item.type === "stat")!;
const list = screen.components.find((item) => item.type === "recordList")!;

export function HomeScreen({ store }: { store: AppStore }) {
  const items = store.records.filter((record) => record.collection === "items");
  return (
    <>
      <Hero emoji={hero.emoji} title={hero.title} body={hero.body} />
      <TurnBanner lastPicker={store.turn.lastPicker} nextPicker={store.turn.nextPicker} />
      <Stat title={stat.title} value={String(store.count("items"))} />
      <RecordList
        title={list.title}
        emptyText={list.emptyText}
        records={items}
        onToggle={(recordId) => store.toggleField("items", recordId, "done")}
      />
    </>
  );
}
