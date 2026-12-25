# Data view patterns

## Choose a renderer

The standalone exports come from `@vlp/web-base/data-views`. Use `VlpDataView` with a reactive `mode` for switching, or choose the corresponding fixed component.

| Mode | Component | Mapping and behavior |
| --- | --- | --- |
| `card` | `VlpCardView` | Tiles in source order with optional subtitle and description |
| `tags` | `VlpTagsView` | Compact labels. `groupField` creates groups containing records. |
| `kanban` | `VlpKanbanView` | `groupField` creates lanes. Configured groups keep empty lanes. |
| `timeline` | `VlpTimelineView` | `timeField` orders records by local day and time. Missing or invalid times sort last. |

`titleField` is required. `subtitleField`, `descriptionField` and `colorField` map raw record properties. Pass CSS color values for accents. Use `timeOrder: 'asc'` for oldest first. The default is descending. Supply timestamps with an explicit offset or epoch milliseconds when the source spans time zones.

`table` belongs to CRUD. `VlpDirectoryView` is a separate single-selection component. The four record modes have no `list` mode. The board provides presentation and selection only. Any drag operation and persisted state transition need an explicit application workflow.

## Controlled board

The host supplies the records, updates `selectedKeys` on `select(record, key)` and owns fetching and pagination. The default `rowKey` is `id`. Use a unique field across sorting and page changes. A numeric `0` and the string `'0'` are different selection keys.

The standard `@vlp/web-base/styles/antdv-next` entry includes these styles. Other hosts import `@vlp/web-base/data-views/style.css` once.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { ref } from 'vue';
import {
  VlpKanbanView,
  type DataViewFields,
  type ViewKey,
  type ViewRecord,
} from '@vlp/web-base/data-views';
import '@vlp/web-base/data-views/style.css';

interface Task {
  code: string;
  title: string;
  state: number;
}

const tasks: Task[] = [
  { code: '001', title: '入库', state: 0 },
  { code: '002', title: '补料', state: 1 },
];
const fields: DataViewFields<keyof Task> = {
  titleField: 'title',
  subtitleField: 'code',
  groupField: 'state',
  groups: [
    { value: 0, label: '待分配' },
    { value: 1, label: '执行中', color: '#126aca' },
    { value: 2, label: '已完成', color: '#14815c' },
  ],
};
const selectedKeys = ref<ViewKey[]>([]);
function select(_record: ViewRecord, key: ViewKey) {
  selectedKeys.value = [key];
}
</script>

<template>
  <VlpKanbanView
    :items="tasks"
    :fields="fields"
    row-key="code"
    :selected-keys="selectedKeys"
    empty-group-text="当前页没有该状态的任务"
    style="height: 420px; overflow: auto"
    @select="select"
  />
</template>
```

- `groups` specifies order, colors and labels. Labels can be translation getters. Values are grouped using their string representation. Unexpected values create additional groups and missing values use `ungroupedText`. Group counts cover the supplied array.
- A constrained height enables independent scrolling in each lane. Lanes stack at container widths of 600 pixels or less. Allow vertical scrolling in a constrained host.
- For multiple selection, toggle keys in the parent. Pass `:selectable="false"` to disable content selection. Manage separate action controls and their permissions explicitly.
- `#item` replaces the default record text inside a selectable button. Put interactive elements in `#leading`, `#status` or `#actions`. `#icon` decorates cards, board tiles and timeline entries. These slots receive `{ record, selected }`. Use `#group="{ group }"` for a section heading and `#empty` for an empty state.
- Supply localized `emptyText`, `emptyGroupText`, `loadingText`, `ungroupedText` or `undatedText` where relevant.

## Standalone directory

`VlpDirectoryView` uses singular `selectedKey` and emits `select(record, key)`. The parent decides the initial selection and what to do when the selected record leaves the array. Invalid or empty keys disable the corresponding button. The available record slots are `#leading`, `#item` and `#actions`. Use `#empty` for an empty directory.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { ref } from 'vue';
import { VlpDirectoryView, type ViewKey, type ViewRecord } from '@vlp/web-base/data-views';

const zones = [{ id: 0, name: '暂存区' }, { id: 1, name: '出库区' }];
const selectedKey = ref<ViewKey>(0);
function select(_record: ViewRecord, key: ViewKey) {
  selectedKey.value = key;
}
</script>

<template>
  <VlpDirectoryView
    :items="zones"
    :fields="{ titleField: 'name' }"
    :selected-key="selectedKey"
    @select="select"
  />
</template>
```

## CRUD view switching

Use the following schema in a `useCrudPage` model that supplies dictionary records. This read-only example uses locale keys from the base dictionary page.

<!-- vlp-check -->
```ts
import { createStandardCrudSchema } from '@vlp/web-base/crud';
import { $t } from '@vlp/web-base/locales';

interface Dictionary {
  id: string;
  dictName: string;
  dictCode: string;
  isValid: number;
  updateTime: string;
}

export const dictionarySchema = createStandardCrudSchema<Dictionary>({
  name: 'dictionaryOverview',
  title: () => $t('system.dict.name'),
  rowKey: 'id',
  enableSelection: true,
  formFields: [],
  rowActions: [],
  toolbarActions: ['refresh'],
  tableColumns: [
    { dataIndex: 'dictName', title: () => $t('system.dict.dictName') },
    { dataIndex: 'dictCode', title: () => $t('system.dict.dictCode') },
    { dataIndex: 'isValid', title: () => $t('system.dict.isValid'), valueType: 'status' },
    { dataIndex: 'updateTime', title: () => $t('system.dict.updateTime') },
  ],
  view: {
    mode: 'table',
    modes: ['card', 'tags', 'kanban', 'timeline'],
    fields: {
      titleField: 'dictName',
      subtitleField: 'dictCode',
      groupField: 'isValid',
      groups: [
        { value: 1, label: () => $t('system.dict.valid') },
        { value: 0, label: () => $t('system.dict.invalid') },
      ],
      timeField: 'updateTime',
    },
  },
});
```

- `view.modes` and `view.fields` are required when setting `view`. The mode list combines `view.mode` (default `table`) with `view.modes`. Include `table` explicitly if starting in a different mode and users should be able to return to the table.
- The switcher appears when more than one mode is available. Browser storage remembers the chosen mode by route and schema name. Use a stable name per entity. A custom `#data-view` slot or expandable master table suppresses the switcher.
- CRUD uses `model.dataSource.value` for the current page. Selection, the first status column, enabled row actions and the pager come from the same model. With `enableSelection`, clicking the record selects one row. Checkboxes toggle multiple rows unless `rowSelectionProps.type` is `'radio'`.
- Use `#view-item` for custom text in alternate views and `#action-extra` for additional controls. `#data-view` replaces the viewport. Its `select(keys, rows)` callback takes arrays, while a standalone view emits one record and key. Bridge them with `select([key], [record])`.
- Check the base dictionary schema in `src/views/system/dict/modules/dict.schema.ts` for editable actions, validity updates and view configuration together.
