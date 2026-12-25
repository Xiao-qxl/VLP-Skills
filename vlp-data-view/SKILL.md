---
name: vlp-data-view
description: Build or review VLP-Web and VConn-Web record views (卡片、分组标签、看板、时间轴、目录) with @vlp/web-base/data-views or CRUD schema.view. Use for view switching, field mapping, selection, grouping, timeline ordering and custom record rendering.
---

# VLP Data Views

Choose the data owner before choosing a view.

- A page that supplies records and handles selection can use `VlpDataView`, a fixed-mode view or `VlpDirectoryView` from `@vlp/web-base/data-views`.
- An existing `CrudPage` can switch views through `schema.view` while keeping its query, selection, actions and pager. Reuse its model.
- Use `CrudMasterDetail` for a parent list that opens an independent child CRUD panel. Its `directory` and `inline` layouts control master navigation.

Read [data view patterns](references/data-view-patterns.md) for the public imports, controlled selection, grouping rules and CRUD examples. Check the installed package's exports and the host's existing CSS imports.

## Implementation checks

1. Identify a stable string or numeric key and the entity fields used for labels, groups and timestamps. Preserve zero and the exact key type.
2. Decide whether counts and ordering refer to the current page or the entire result. All views operate on supplied records. Obtain a suitable dataset before promising global totals or a global timeline.
3. Keep selection in the owner. Use the appropriate slots for content and actions so keyboard users can activate them separately.
4. Check empty and loading states, missing fields, filter and page changes, selection, localized text and narrow containers. For CRUD, switch back to the table and verify the same records and permissions.
