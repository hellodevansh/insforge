import { useCallback, useMemo, useState } from "react";
import {
  createRecord as createRecordFn,
  seedRecords,
  toggleField as toggleFieldFn,
  whoseTurn,
  type AppRecord,
  type DinnerTurn
} from "./logic";
import { appSpec } from "./spec";
import { dinnerGroup } from "./theme";

export type AppStore = {
  records: AppRecord[];
  createRecord: (collection: string, data: Record<string, unknown>) => void;
  toggleField: (collection: string, recordId: string, field: string) => void;
  count: (collection: string) => number;
  turn: DinnerTurn;
};

export function useAppStore(): AppStore {
  const [records, setRecords] = useState<AppRecord[]>(() => seedRecords(appSpec));

  const createRecord = useCallback((collection: string, data: Record<string, unknown>) => {
    setRecords((current) => createRecordFn(current, collection, data));
  }, []);

  const toggleField = useCallback((collection: string, recordId: string, field: string) => {
    setRecords((current) => toggleFieldFn(current, collection, recordId, field));
  }, []);

  const count = useCallback(
    (collection: string) => records.filter((record) => record.collection === collection).length,
    [records]
  );

  const turn = useMemo<DinnerTurn>(() => {
    const pickHistory = records
      .filter((record) => record.collection === "items" && record.data.done === true)
      .map((record) => String(record.data.picker ?? record.data.title ?? ""))
      .filter(Boolean);
    return whoseTurn(dinnerGroup, pickHistory);
  }, [records]);

  return { records, createRecord, toggleField, count, turn };
}
