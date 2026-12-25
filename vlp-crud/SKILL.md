---
name: vlp-crud
description: Build, refactor, review or check VLP-Web and VConn-Web entity management pages (增删改查、主子表、查询分页、导入导出) using @vlp/web-base/crud. Covers typed schemas, API mapping, action permissions, validity, copy, duplicate checks and integration with multiple views.
---

# VLP CRUD

Start at the target page, API and adjacent schemas. Confirm the version and public exports of the package the app resolves. A linked Web-Base checkout can have different exports from the registry release with the same version.

1. Check the entity key, pagination contract, field types, foreign keys, locale keys, permissions and endpoints for each requested action. Use [CRUD patterns](references/crud-patterns.md) for the typed template and adapter decision.
2. Use `createStandardCrudSchema<T>({ title, name, rowKey, tableColumns, formFields, ... })`. Put `form` and `detail` at the top level. Use `defineCrudSchema<T>()({ ... })` for a full schema with `drawer`. Put reusable schema configuration in its own module.
3. Compose `useCrudPage<T>({ api, schema, load })` and `<CrudPage :model="crud" />`. Use `createCrudSearchFormConfig` for search layout, `access` for actions and `validity` for status changes. Limit actions to the actual backend contract.
4. Use `CrudMasterDetail` for selectable, resizable or expandable master/detail pages. For a separate parent-controlled child, bind `contextParams` and `load.watch` to the parent ID. See the master/detail section of the reference before choosing. Use `vlp-layout` for layout details and `vlp-data-view` for `schema.view` or standalone views when available.
5. Prefer the automatic form for ordinary fields. For a complex editor use `#form-drawer` and `useCrudFormPanel`, forwarding the slot's session-bound `submit` callback. Use `vlp-form` and `vlp-popup` for standalone forms and dialogs.
6. Verify the requested flows. Run the bundled `scripts/check-crud.mjs` with `node` and workspace-relative targets. Use `--workspace <root>` from outside the paired repository and `--typecheck` for both apps. With no target it scans both view trees. If the built entry is missing or stale, distinguish it from a page error.

## Review checks

- Keep `load` in configuration. Call `fetchList`, `resetSelection` and `clearData` on the model. Avoid writing the data array or pagination total from a page.
- For CRUD fields use `field`, `formItemClass`, `rules`, `dependencies` and optional `modes`, `visible`, `transformIn` or `transformOut`. A direct Vben form uses `fieldName`. Keep the ID outside the visible form.
- Use `DictSelect` with `dictKey`, `ApiSelect` for remote data and `InputNumber` with numeric limits. Check number/string consistency. Replace legacy `JInput`, `JDictSelectTag`, `IsValidSwitch`, `colProps` and `dynamicRules`.
- Use delayed translations where the contract accepts `CrudText`. Use named built-in actions such as `'refresh'` and string icons for custom actions. Render custom icons with `VlpIcon` from `@vlp/web-base/icons`.
- Test parent changes including an empty selection, permission restrictions, pagination after deletion, edited copies, validation failure, double confirmation and reopening while prior work is pending. Never use a live write to check an example.
