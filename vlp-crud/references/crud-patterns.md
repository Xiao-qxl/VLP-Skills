# VLP CRUD patterns

## A standard page

This illustrative endpoint accepts the standard list and mutation URLs, supports duplicate checks and uses numeric validity. Replace the endpoint, access prefix, dictionary key and translations with those confirmed in the target project. Split the schema factory from the page in production.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import {
  CRUD_POPUP_SIZES, CrudPage, createCrudDuplicateCheckRule,
  createCrudSearchFormConfig, createCrudUpdateTimeColumn, createCrudUrls,
  createCrudValidStatusColumn, createRequestCrudApiAdapter,
  createStandardCrudSchema, useCrudPage,
} from '@vlp/web-base/crud';
import { $t } from '@vlp/web-base/locales';

interface Station {
  id: string;
  stationCode: string;
  isValid: 0 | 1;
  updateTime?: string;
}

const urls = createCrudUrls('/fleet/station');
const schema = createStandardCrudSchema<Station>({
  name: 'fleet-station',
  title: () => $t('ui.station'),
  rowKey: 'id',
  access: 'FleetStation',
  queryForm: [
    { field: 'stationCode', label: () => $t('ui.stationCode'), component: 'Input', queryMode: 'fuzzy' },
  ],
  tableColumns: [
    { dataIndex: 'stationCode', title: () => $t('ui.stationCode') },
    createCrudValidStatusColumn<Station>({
      title: () => $t('ui.isValid'),
      enabledText: () => $t('common.enabled'),
      disabledText: () => $t('common.disabled'),
    }),
    createCrudUpdateTimeColumn<Station>(() => $t('ui.updateTime')),
  ],
  formFields: [
    {
      field: 'stationCode', component: 'Input', required: true,
      label: () => $t('ui.stationCode'),
      rules: createCrudDuplicateCheckRule({ field: 'stationCode', url: urls.duplicateCheck }),
    },
    {
      field: 'isValid', component: 'DictSelect', defaultValue: 1,
      componentProps: { dictKey: 'isValid', stringToNumber: true },
      label: () => $t('ui.isValid'), required: true,
    },
  ],
  form: {
    display: 'modal',
    panelClass: CRUD_POPUP_SIZES.md.widthClass,
    wrapperClass: CRUD_POPUP_SIZES.md.gridClass,
  },
  detail: { enabled: true },
  rowActions: ['detail', 'edit', 'delete'],
  toolbarActions: ['create', 'copy', 'batchDelete', 'refresh'],
});

const crud = useCrudPage<Station>({
  schema,
  api: createRequestCrudApiAdapter<Station>(urls),
  load: { immediate: true },
  searchForm: createCrudSearchFormConfig({ commonConfig: { labelWidth: 80 } }),
});
</script>

<template>
  <CrudPage :model="crud" />
</template>
```

The standard factory builds `drawer.form` from `title` and `formFields` and disables detail by default. For a custom form with no generated fields, set `formFields: []` and `form: { enabled: true }` so the form slot renders. For read-only pages remove create, copy, edit and delete explicitly. Use `defineCrudSchema<T>()` when supplying the entire `queryForm`, `tableColumns`, `name`, `rowKey` and optional `drawer` directly.

## Request strategy

| API shape | Mapping |
| --- | --- |
| Conventional URLs | `createCrudUrls(prefix, overrides)` and `createRequestCrudApiAdapter<T>(urls, options)` |
| Module with `getStationList` or other named functions | Pass as `api` with optional `apiResolveOptions.methodMap`, `listPayloadPath` or `mapListResult` |
| API with its own `list` function | Treated as a complete adapter. It must already return `{ items, total }`. Method discovery and `apiResolveOptions` are bypassed. |
| Nonstandard query/response | `createCrudApiAdapter` with `mapListQuery` and `mapListResult`. Without the latter the result passes through. |

- Request and named-method adapters accept arrays, `records` or `items`, including under `result`. A server total of zero is valid. Configure `listDataFieldCandidates` and `listTotalField` when needed. Normalize custom adapters explicitly.
- In beta.58, search and reset clear configured search fields omitted from the submitted values. Include any filter you want to keep. For pagination alone, omit the sorter argument to preserve the active sort. An empty sorter object clears it.
- The query controller supplies `pageNo`, `pageSize`, `column` and `order` and wraps nonempty fuzzy strings in asterisks. Avoid double transformation. Request adapter options include `transformQuery`, `transformListItem`, `transformPayload`, `requestMethod` and per-action `requestParams`.
- `createCrudUrls` generates `/copy` even if the server has no copy endpoint. Use `{ copy: undefined }` to let the model drop the row key and call create. With copy enabled the edited payload goes to `copyFromForm` by PUT. Check delete and batch-delete support separately. Only expose Excel import/export when supported.
- Request `contextParams` is evaluated per request, including deletes, import and export. For duplicate checks pass the same parent key via `extraValues`. With only `field` and `url` the rule factory receives CRUD mode and record automatically.

## Actions and forms

- A string `access` prefix maps create/copy to `:Add`, edit to `:Edit` and delete/batchDelete to `:Delete`. Use an explicit access object for different codes and import/export permissions. Custom actions use their own `access`. Check server permissions independently.
- Use `createCrudUpdateByColumn`, `createCrudUpdateTimeColumn` and `createCrudValidStatusColumn` for common columns. `createCrudDeleteActions` builds confirmation text from `label` and `messagePrefix`. A status column alone displays a value.
- To toggle a status column, set `validity: { label, update, updateBatch }` with the real handlers. They receive a string ID or string ID array and a numeric `0 | 1`. Batch actions appear when `updateBatch` is configured. Use `canToggle` and `canBatchToggle` for row constraints. The default field is `isValid` and permission defaults to edit. Use `form.headerSwitchField` for a matching header switch.
- `#form-drawer` supplies `open`, `mode`, `record`, `close`, `submit` and `success`. Pass the slot's `submit` to your editor. In beta.58 a successful write releases the lock and closes its editor before `afterSubmit`, the optional list refresh and `drawer.onFormSuccess`. A failed callback or refresh shows a warning and lets the remaining steps run. Retry only the failed step. Reserve `mutation.onError` for preparation and write failures. The three callbacks expire when the editor closes or is replaced. A custom panel may display copy as create. Keep the original copy mode in the model. `mutation` supports `transformPayload`, `beforeSubmit`, `afterSubmit`, `onError` and `refetch`.

## Master/detail and views

For standard details create a child model inside `createDetail(parent)` and capture `parent.id`. In beta.58, the built-in detail pane calls `detail.fetchList()` when a master query replaces the record object for the same ID. Avoid a second refresh watcher. Editing the object in place does not trigger this reload. Inline rows can be open concurrently. For a bespoke child render `#detail="{ record, panelProps }"`. Examples in a paired checkout include `src/views/system/dict/index.vue` and `src/views/system/role/list.vue` in Web-Base.

When an external parent owns selection, use a computed ID such as `computed(() => parent.selectedRow.value?.id ?? '')` so zero remains valid. Bind `contextParams: () => ({ parentId: parentId.value })`, `load: { enabled: () => parentId.value !== '', watch: parentId }` and render the child only when the ID is present. In beta.58 switching parents clears old rows and selection immediately, closes open editors and invalidates pending loads and submissions. Switching from A to B and back to A within one tick reloads A once. Watch stable keys so re-fetching the same parent preserves the editor. Include every reload dependency in `watch` if supplied.

`CrudMasterDetailEmpty` is available outside the automatic layout. A disabled load clears data by default. Explicit `fetchList()` still requests data. Discarding late results cannot cancel a request the server already received.

Use `schema.view` for table/card/tags/kanban/timeline switching on the current page. `directory` belongs to master/detail layouts. For standalone records see `@vlp/web-base/data-views`. Persisted view choices use route and schema name, so choose stable, distinct names.
