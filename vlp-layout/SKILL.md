---
name: vlp-layout
description: Build or review VLP-Web and VConn-Web master-detail CRUD (主子表), directory navigation with a detail panel, inline expansion, split panes and draggable dividers. Use for CrudMasterDetail, createDetail, custom detail slots or VlpSplitDivider.
---

# VLP Layout

Choose the component by who owns the records and the pane sizes.

- Use `CrudMasterDetail` from `@vlp/web-base/crud` for a master CRUD model with per-record details. Keep entity schemas and APIs in the normal CRUD layer.
- Use `VlpSplitDivider` from `@vlp/web-base/split-divider` when the page already owns both panes and only needs resizing.
- For a directory of supplied records, use `VlpDirectoryView` from `@vlp/web-base/data-views`. For cards, tags, a board or a timeline within one list, use `schema.view` or a standalone data view.

Read [layout patterns](references/layout-patterns.md) for the required layout, a checked page example and the slot contract. Confirm the public subpaths in the consumer's installed package.

## Master and detail

1. Identify the master row key and the child foreign key. Keep numeric zero and leading zeros intact. Enable selection on the master and give each schema a stable, distinct name.
2. Pick a default `mode`. Include the allowed layouts in `modes` only when users should switch. Let the component manage selection reconciliation, empty details, responsive stacking and persistence.
3. For a standard child list, construct a fresh `useCrudPage` in `createDetail(parent)`. Capture the supplied parent's ID for requests and duplicate checks. A shared selected row can change while multiple details remain expanded.
4. Use `#detail` when the child owns its requests, controls or dialogs. Use `#detail-data-view` to customize only the rendering of a factory-created model.

## Verification

Exercise no selection, one selection, multiple selections, filtering, pagination and deletion. Expand two parents together and check child parameters and form state independently. Check keyboard resizing, narrow containers, reload with saved preferences and the fallback when browser storage is unavailable.
