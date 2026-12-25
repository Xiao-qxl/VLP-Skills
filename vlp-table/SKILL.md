---
name: vlp-table
description: Build and review custom tables (自定义表格) in VLP-Web and VConn-Web. Use for antdv-next Table cells, row selection, server pagination, editable grids, or VXE proxy queries and renderers in configured apps. Use vlp-crud for standard entity management.
---

# VLP Table

Choose the table from the data owner and the interactions the page needs.

- For an entity list with search, selection, mutations or detail panels, start with `CrudPage` and `useCrudPage` from `@vlp/web-base/crud`. Check the `#bodyCell` slot before replacing the table.
- For a custom table with caller-owned rows or controls, use `Table` from `antdv-next`. Web-Base also registers it as `ATable`.
- For supplied records shown as cards, tags, a kanban board, a timeline or a directory, check `@vlp/web-base/data-views`.
- For grid-specific behavior, confirm the target application has a configured `useVbenVxeGrid` adapter. VConn does not install the Web-Base source adapter at startup. A successful plugin import alone cannot establish readiness.

Read [table patterns](references/table-patterns.md) for the Antdv example, pagination contract and VXE prerequisites.

Keep a stable row key, explicit column types and one owner for loading, pagination and selection. Check the API's field names, total count and permission rules before wiring actions. Test empty and failed queries, stale responses, page-size changes, selection after filtering and narrow widths.
