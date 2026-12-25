# Popup patterns

## Automatic CRUD editor

Use top-level `title` and `formFields` in `createStandardCrudSchema<T>({...})`. Set `form.display` to `'modal'` (default) or `'drawer'`. For a two-column modal use `form: { panelClass: CRUD_POPUP_SIZES.md.widthClass, wrapperClass: CRUD_POPUP_SIZES.md.gridClass }`. Presets `sm`, `md` and `lg` pair one, two and three columns with matching widths. The automatic editor already synchronizes records, validates and delegates to the CRUD model.

## Custom entity editor

The `#form-drawer` slot works for modal and drawer displays. With an entirely custom schema, set `formFields: []` and `form: { enabled: true }` so the slot mounts. Pass `open` and `record` from the slot. Use the slot's mode to choose the title in the parent. Keep copy mode in the CRUD model. Forward a false `update:open` to the slot's `close()` and bind `:save="submit"` using the slot callback. It expires when the editor closes or is replaced. The CRUD model handles persistence and refresh.

The following VConn child takes a stable record, a loader for select options, a localized title and a save callback. Keep `<Form />` mounted during initialization. Apply `!ready || submitting` to any extra interactive controls in header or footer slots.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { ref } from 'vue';
import { CRUD_POPUP_SIZES, useCrudFormPanel } from '@vlp/web-base/crud';
import { $t } from '@vlp/web-base/locales';

interface Values {
  stationName: string;
  mapId: string;
}
interface Station extends Values {
  id: string;
}
type MapOption = { label: string; value: string };

const props = defineProps<{
  open: boolean;
  mode: 'create' | 'edit';
  record: Station | null;
  title: string;
  loadMaps: (signal: AbortSignal) => Promise<MapOption[]>;
  save: (values: Values) => Promise<boolean | void>;
}>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const maps = ref<MapOption[]>([]);

const { Panel, Form, ready, submitting, resetValues } = useCrudFormPanel<Station, Values>({
  display: 'modal',
  open: () => props.open,
  mode: () => props.mode,
  record: () => props.record,
  title: () => props.title,
  panelOptions: { class: CRUD_POPUP_SIZES.sm.widthClass },
  formOptions: { layout: 'vertical', wrapperClass: CRUD_POPUP_SIZES.sm.gridClass },
  async beforeReset(_record, isCurrent, signal) {
    const options = await props.loadMaps(signal);
    if (isCurrent()) maps.value = options;
  },
  schema: () => [
    {
      component: 'Input',
      fieldName: 'stationName',
      label: $t('ui.stationName'),
      rules: 'required',
    },
    {
      component: 'Select',
      componentProps: { options: maps.value },
      fieldName: 'mapId',
      label: $t('ui.mapName'),
      rules: 'selectRequired',
    },
  ],
  mapRecord: row => ({
    stationName: row?.stationName ?? '',
    mapId: row?.mapId ?? '',
  }),
  onSubmit: values => props.save(values),
  onOpenChange: open => emit('update:open', open),
});
defineExpose({ resetValues });
</script>

<template>
  <Panel>
    <div :aria-busy="!ready || submitting">
      <Form />
    </div>
  </Panel>
</template>
```

### Panel lifecycle

- Select `display` at setup. Keep the record stable during each edit. In beta.58 `CrudPage` mounts a new editor for each session. For persistent editors the optional `mode` and `record` trigger reinitialization. Closing and reopening the same record in one tick discards the old draft when the hook observes both transitions. Map copy to create for the child.
- `beforeReset(record, isCurrent, signal)` prepares options. Pass the signal to requests here and in `mapRecord(record, signal)`. Check `isCurrent()` after each await before changing shared state. Return data from `mapRecord`, which may be async. Use `afterReset(record, values)` for synchronous auxiliary state. Stale results are discarded. Already-sent requests may still complete.
- Initialization failure closes the current panel so it can reopen cleanly. Surface errors through the app's request handling. Avoid substituting an empty assignment list after a failed lookup. Await `resetValues(record)` to reapply values without running `beforeReset`. Pass `null` for create defaults. Handle rejected resets and retry before submitting.
- `ready` becomes true after successful initialization. `submitting` covers validation and persistence. Return the actual save promise. Rejection or `false` keeps the panel open. A resolved `void` signals success. Do not wrap this in another submit lock. When using the CRUD slot, let the model handle warnings from post-save callbacks. A failed follow-up action must never trigger a second write.
- `panelOptions` supports `class`, `closeOnClickModal` and modal `draggable`. `formOptions` supports `commonConfig`, `layout` and `wrapperClass`. Use a standalone popup for a custom `onBeforeClose` guard. Older packages may lack the readiness flag and stale-result protection.

## Independent guarded drawer

This child owns the drawer. The parent calls the exposed `open()` or `close()` and observes `open-change`. The guard can veto dismissal. A refused close does not produce a visibility change. `api.close()` returns `Promise<void>`, so its resolution alone cannot establish that the drawer closed.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { ref, watch } from 'vue';
import { Input } from 'antdv-next';
import { useVbenDrawer } from '@vlp/web-base/common-ui';

const props = defineProps<{
  title: string;
  confirmDiscard: () => Promise<boolean>;
  save: (name: string) => Promise<void>;
}>();
const emit = defineEmits<{
  'open-change': [open: boolean];
  error: [reason: unknown];
}>();
const name = ref('');
const initial = ref('');
let saving = false;
let checking = false;

const [Drawer, api] = useVbenDrawer({
  title: props.title,
  closeOnClickModal: false,
  onOpenChange: open => emit('open-change', open),
  async onBeforeClose() {
    if (saving || checking) return false;
    if (name.value === initial.value) return true;
    checking = true;
    try {
      return await props.confirmDiscard();
    } catch (error) {
      emit('error', error);
      return false;
    } finally {
      checking = false;
    }
  },
  onConfirm: submit,
});
const visible = api.useStore(state => Boolean(state.isOpen));
watch(() => props.title, title => api.setState({ title }));

function open(value: string) {
  if (visible.value || saving || checking) return;
  initial.value = value;
  name.value = value;
  api.open();
}

async function submit(): Promise<void> {
  if (saving || checking || !visible.value) return;
  saving = true;
  api.lock();
  try {
    const value = name.value;
    await props.save(value);
    initial.value = value;
  } catch (error) {
    emit('error', error);
    return;
  } finally {
    saving = false;
    api.unlock();
  }
  await api.close();
}

defineExpose({ open, close: () => api.close() });
</script>

<template>
  <Drawer>
    <Input v-model:value="name" :aria-label="props.title" />
  </Drawer>
</template>
```

For a schema form inside an independent popup, use `showDefaultActions: false` and put `await formApi.validate()` and `await formApi.getValues<T>()` inside the protected `try` above. Return on invalid input. Use `onBeforeClose` for all guarded close paths. A custom `onCancel` must delegate to `api.close()` to exercise the guard. Avoid calling `close()` recursively inside the guard.

## Other ownership patterns

- For a local modal, use `useVbenModal` from `@vlp/web-base/common-ui`. Configure width through `class`, optionally enable `centered` and `draggable`. For read-only details, set `footer: false`.
- In a controlled child, watch the external `open` prop and drive `api.open()` or `api.close()`. Emit the actual `update:open` from `onOpenChange`. For a guarded dismissal, route the parent's close request through the child before changing the prop.
- For a connected component, the parent calls `useVbenModal({ connectedComponent: EditRecordModal })` and mounts the returned component once. After mount call `api.setData({ mode, record }).open()`. In the child call `useVbenModal` and read `api.getData<EditContext>()` on open. Configure popup state inside the child or via `api.setState`. `setData` alone does not reopen or reinitialize an already-open popup.
- In nested flows, keep each popup API distinct and close the active layer only. `destroyOnClose` can recreate content. Reset state that lives outside the destroyed subtree on every open.
