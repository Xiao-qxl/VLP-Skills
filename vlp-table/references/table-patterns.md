# Table patterns

## VConn custom table

A parent can fetch a small set of records and pass them to a read-only table. Here the parent supplies localized headings. The component uses public imports and keeps the row ID separate from the displayed name.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { computed } from 'vue';
import { Table as ATable, Tag as ATag, type TableColumnsType } from 'antdv-next';
import { useI18n } from '@vlp/web-base/locales';

interface DeviceRow {
  id: string;
  name: string;
  enabled: boolean;
}

const props = defineProps<{
  rows: DeviceRow[];
  loading: boolean;
  nameTitle: string;
  statusTitle: string;
}>();
const { t } = useI18n();
const columns = computed<TableColumnsType<DeviceRow>>(() => [
  { key: 'name', dataIndex: 'name', title: props.nameTitle },
  { key: 'enabled', dataIndex: 'enabled', title: props.statusTitle, width: 120 },
]);
</script>

<template>
  <ATable
    row-key="id"
    :columns="columns"
    :data-source="props.rows"
    :loading="props.loading"
    :pagination="false"
  >
    <template #bodyCell="{ column, record, text }">
      <ATag v-if="column.key === 'enabled'" :color="record.enabled ? 'success' : 'default'">
        {{ t(record.enabled ? 'common.enabled' : 'common.disabled') }}
      </ATag>
      <template v-else>{{ text }}</template>
    </template>
  </ATable>
</template>
```

For a standard CRUD page, put status formatting in the schema with `valueType: 'status'`. Reserve custom cells for additional behavior.

## Server pagination and selection

- Bind a controlled `pagination` object with `current`, `pageSize` and the server's `total`. When the parent already renders a pager, keep `:pagination="false"` on the table.
- Antdv emits `change(pagination, filters, sorter, extra)`. Map the page and allowed sort fields to the endpoint. Reset to page one for a new filter. Preserve a returned total of zero.
- Keep only the latest query's rows, total and loading state. Invalidate pending requests when the context changes or clears.
- Use `rowSelection.selectedRowKeys` and `rowSelection.onChange` for controlled selection. Decide explicitly whether selection survives a page change. Clear incompatible IDs when the parent changes.
- Keep pending edits separate from incoming rows and gate mutations by permission. After deleting the last row of a page, reconcile the current page with the new total.

## VXE prerequisites

Inside Web-Base the module `src/adapter/vxe-table.ts` calls `setupVbenVxeTable`, supplies the form factory, sets defaults and registers renderers. Its source alias `#/adapter/vxe-table` resolves within Web-Base. VConn's `#/*` belongs to VConn itself.

The public `@vlp/web-base/plugins/vxe-table` export contains the raw wrapper and its types. The wrapper calls `useTableForm` even with no search fields. Check for setup with `useVbenForm` or an application provider supplying that factory, plus any renderer registrations. Without setup, use the Antdv pattern above or address VXE initialization at the application boundary if the task requires VXE.

## Configured VXE grids

Use the application's configured hook. Pass the following options as `gridOptions` only after confirming the adapter maps `items` and `total`. The example maps a server contract with `pageNo`, `pageSize` and `records`.

<!-- vlp-check -->
```ts
import type { VxeTableGridOptions } from '@vlp/web-base/plugins/vxe-table';

interface Row { id: string; name: string }
type FetchPage = (query: { pageNo: number; pageSize: number; name?: string }) =>
  Promise<{ records: Row[]; total: number }>;

export function gridOptions(fetchPage: FetchPage, nameTitle: string): VxeTableGridOptions<Row> {
  return {
    columns: [{ field: 'name', title: nameTitle }],
    rowConfig: { keyField: 'id' },
    pagerConfig: {},
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const result = await fetchPage({
            name: formValues?.name,
            pageNo: page.currentPage,
            pageSize: page.pageSize,
          });
          return { items: result.records, total: result.total };
        },
      },
    },
  };
}
```

- Use `formOptions.schema` for search. The wrapper disables native `gridOptions.formConfig`. Enable `toolbarConfig.search` to toggle the search form. A field slot named `tenant` becomes `#form-tenant`.
- For local rows omit the proxy and set `gridOptions.data`, updating it with `gridApi.setGridOptions({ data: rows })`. Existing code using the wrapper's top-level `tableData` updates it via `gridApi.setState({ tableData: rows })`. Keep one data source and verify clearing the final row.
- Use `gridApi.query(params)` to refresh the current query and `gridApi.reload(params)` to reload after search or reset. Use `setLoading` for caller-owned work.
- Compose the toolbar through `#table-title`, `#toolbar-actions` and `#toolbar-tools`.
- Check which renderers are registered. The Web-Base adapter defines `CellTag`, `CellImage`, `CellLink`, `CellSwitch` and `CellOperation`. Persist a switch in `attrs.beforeChange(value, row)` and return `false` to reject the change. For operations, `show(row)` controls visibility and `attrs.onClick({ code, row })` receives the action. The delete preset uses `attrs.nameField` for its confirmation.
