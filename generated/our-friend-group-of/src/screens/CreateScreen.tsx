import { CopyBlock, RecordForm } from "../components/ui";
import { appSpec } from "../spec";
import type { AppStore } from "../store";

const screen = appSpec.screens.find((item) => item.id === "create")!;
const context = screen.components.find((item) => item.type === "text")!;
const form = screen.components.find((item) => item.type === "form")!;
const collection = appSpec.collections.find((item) => item.id === form.collection)!;
const createAction = appSpec.actions.find((action) => action.id === form.actionId)!;

const fields = (form.fields ?? [])
  .map((fieldId) => collection.fields.find((field) => field.id === fieldId))
  .filter((field): field is (typeof collection.fields)[number] => Boolean(field));

export function CreateScreen({ store }: { store: AppStore }) {
  return (
    <>
      <CopyBlock title={context.title} body={context.body} />
      <RecordForm
        fields={fields}
        submitLabel={createAction.label ?? "Create"}
        onSubmit={(values) => store.createRecord("items", { ...values, done: false })}
      />
    </>
  );
}
