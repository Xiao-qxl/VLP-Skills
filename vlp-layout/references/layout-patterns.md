# Layout patterns

## Master-detail modes

`CrudMasterDetailConfig<Parent>` requires `mode` and `titleField`. The toolbar offers the default plus `modes`. Include the default in the list of allowed modes when switching. Omit `modes` for a fixed layout.

| Mode | Behavior | Sizing |
| --- | --- | --- |
| `directory` | Single selection. On list or layout changes, falls back to the first valid visible row if there is no single selection. Shows a title, optional subtitle and the first status column. | `directoryWidth` in pixels, default 380 |
| `horizontal` | Two tables side by side. One selected master shows its detail. | `horizontalRatio` is a fraction of the available width, default 0.45 |
| `vertical` | Stacked panels. One selected master shows its detail. | Master height fits content until the user resizes it |
| `inline` | Entering this mode expands a single selected row. Further expansions are independent of checked rows. | `inlineHeight` defaults to 360 pixels. `inlineFitContent` lets rows fit their content. |

The component stores the mode, directory width, horizontal ratio and explicit vertical height in browser storage by route pattern and master schema name. Narrow directory and horizontal layouts can temporarily stack without changing the saved preference. Use the slot's `vertical` flag for the actual orientation.

## One model per parent

This read-only example uses the dictionary endpoints from the base system. It assumes an initialized VLP app with the usual router and styles. Adapt the fields, permissions and endpoints to the target product. The working editable example lives in the base repository at `src/views/system/dict/index.vue`.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { Page } from '@vlp/web-base/common-ui';
import {
  CrudMasterDetail,
  createRequestCrudApiAdapter,
  useCrudPage,
  type CrudMasterDetailConfig,
} from '@vlp/web-base/crud';
import { $t } from '@vlp/web-base/locales';

interface Dictionary {
  id: string;
  dictName: string;
  dictCode: string;
}
interface Item {
  id: string;
  dictId: string;
  itemText: string;
  itemValue: string;
}

const layout: CrudMasterDetailConfig<Dictionary> = {
  mode: 'directory',
  modes: ['directory', 'horizontal', 'vertical', 'inline'],
  titleField: 'dictName',
  subtitleField: 'dictCode',
};

const master = useCrudPage<Dictionary>({
  name: 'dictionaryBrowser',
  rowKey: 'id',
  enableSelection: true,
  api: createRequestCrudApiAdapter<Dictionary>({ list: '/sys/dict/list' }),
  load: { immediate: true },
  tableColumns: [
    { dataIndex: 'dictName', title: () => $t('system.dict.dictName') },
    { dataIndex: 'dictCode', title: () => $t('system.dict.dictCode') },
  ],
  rowActions: [],
  toolbarActions: ['refresh'],
});

function createDetail(parent: Dictionary) {
  const dictId = parent.id;
  return useCrudPage<Item>({
    name: 'dictionaryItems',
    rowKey: 'id',
    api: createRequestCrudApiAdapter<Item>(
      { list: '/sys/dictItem/list' },
      { contextParams: { dictId } },
    ),
    load: { enabled: dictId != null && dictId !== '' },
    tableColumns: [
      { dataIndex: 'itemText', title: () => $t('system.dict.item.itemText') },
      { dataIndex: 'itemValue', title: () => $t('system.dict.item.itemValue') },
    ],
    rowActions: [],
    toolbarActions: ['refresh'],
  });
}
</script>

<template>
  <Page auto-content-height>
    <CrudMasterDetail
      :master="master"
      :config="layout"
      :create-detail="createDetail"
      :master-heading="$t('system.dict.name')"
      :detail-heading="$t('system.dict.item.name')"
    />
  </Page>
</template>
```

- A detail instance is keyed by the parent ID. Capture this ID inside the factory for list queries, mutations and supported transfers. Pass the same ID separately to `createCrudDuplicateCheckRule` using `extraValues: { dictId }`. Each model keeps its own pagination and editor.
- `load.enabled` gates automatic requests. Guard manual actions and `fetchList()` separately when a parent can be missing. If a legacy page intentionally shares a child model, watch the actual parent ID to catch switches between two valid IDs.
- `masterShowPagination` and `detailShowPagination` control pager visibility. Hiding a pager does not fetch additional records. For inline details with `inlineFitContent`, the pager defaults to hidden. Set `detailShowPagination: true` when a paged result must remain navigable.

## Custom detail

Replace the factory binding in the previous template with a `#detail` slot when the panel has its own workflow. This example renders the selected parent directly.

```vue
<CrudMasterDetail :master="master" :config="layout">
  <template #detail="{ record, vertical }">
    <section :class="{ stacked: vertical }">
      <h3>{{ record.dictName }}</h3>
      <p>{{ record.dictCode }}</p>
    </section>
  </template>
</CrudMasterDetail>
```

- `#detail` takes precedence over `createDetail`. The slot receives `record`, `mode`, `vertical` and `panelProps`. Forward `v-bind="panelProps"` to a panel that implements the stacked height controls. See `src/views/system/role/list.vue` in the base repository.
- For a factory-created detail, `#detail-cell` customizes a table cell and `#detail-data-view` replaces the data viewport while retaining the model and pager.
- `#master-cell` and `#form-drawer` customize the master table and editor. `empty-description` configures the built-in unselected state.

## Standalone split panes

The standard `@vlp/web-base/styles/antdv-next` entry includes the divider styles. Import the standalone CSS once in other hosts.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { ref } from 'vue';
import { VlpSplitDivider } from '@vlp/web-base/split-divider';
import '@vlp/web-base/split-divider/style.css';

defineProps<{ resizeLabel: string }>();
const width = ref(320);
</script>

<template>
  <div style="overflow-x: auto">
    <div style="display: flex; min-height: 320px">
      <aside :style="{ flex: 'none', width: width + 'px' }">
        <slot name="directory" />
      </aside>
      <VlpSplitDivider
        v-model:width="width"
        :label="resizeLabel"
        :min-width="200"
        :max-width="520"
      />
      <main style="flex: 1; min-width: 300px"><slot /></main>
    </div>
  </div>
</template>
```

`direction` describes movement. Use `horizontal` with `v-model:width` for the left pane or `vertical` with `v-model:height` for the top pane of a column flex container. Supply a localized `label`. Numeric limits are pixels. A function limit receives the divider element and current size once per gesture. Match the host's responsive constraints and reserve room for the other pane.

The arrow keys move by `step` (default 20 pixels). Home and End move to the minimum and defined maximum. Persist the final size on `@change` if needed. A standalone host owns storage and restores a size appropriate to its current container.
