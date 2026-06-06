import { BarChart, Progress, Timeline } from "../components/ui";
import { appSpec } from "../spec";
import type { AppStore } from "../store";

const screen = appSpec.screens.find((item) => item.id === "pulse")!;
const progress = screen.components.find((item) => item.type === "progress")!;
const chart = screen.components.find((item) => item.type === "barChart")!;
const timeline = screen.components.find((item) => item.type === "timeline")!;

export function PulseScreen({ store }: { store: AppStore }) {
  const items = store.records.filter((record) => record.collection === "items");
  const scores = items.map((record) => Number(record.data.score ?? 0));
  return (
    <>
      <Progress title={progress.title} value={Number(progress.value ?? 60)} />
      <BarChart title={chart.title} values={scores.length ? scores : [0]} />
      <Timeline title={timeline.title} emptyText={timeline.emptyText} records={items} />
    </>
  );
}
