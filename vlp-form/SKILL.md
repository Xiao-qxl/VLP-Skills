---
name: vlp-form
description: Build or review VLP-Web and VConn-Web forms with useVbenForm, CRUD form fields or custom entity editors. Use for 表单, 字典下拉, field dependencies, validation, async options, edit or copy initialization, uploads and payload conversion.
---

# VLP Form

Identify the owner of the form before changing its schema. Check the installed `@vlp/web-base` version, adjacent editors, field types, dictionary keys and the endpoint's payload.

| Owner | Configuration |
| --- | --- |
| Automatic CRUD editor | `createStandardCrudSchema` with top-level `title`, `formFields` and optional `form`. Use `field` in `CrudFormField<T>`. The editor validates and the CRUD model saves. |
| Custom entity modal or drawer | `useCrudFormPanel` from `@vlp/web-base/crud`. Provide `schema`, `mapRecord`, `open`, `title` and `onSubmit`. Return the save promise. See `vlp-popup` for panel ownership and guards. |
| Standalone form | `useVbenForm` with `fieldName` in each `VbenFormSchema` and one `<Form />`. The page owns reset, validation and submission. |

Read [form patterns](references/form-patterns.md) for the checked standalone example, registered controls, dependencies and transformations.

- Use the local typed form adapter inside Web-Base. In VConn use public exports from `@vlp/web-base/common-ui/form` or `@vlp/web-base/common-ui`. Bootstrap owns setup.
- Use `DictSelect` with `dictKey`. Enable `stringToNumber` only for numeric codes. Preserve leading zeros in identifiers. Match the selected value and option value types.
- Use `dependencies.triggerFields` for field relationships and `formItemClass` for grid spans. Keep IDs outside the visible schema and map them at the persistence boundary.
- For manual saves, guard synchronously before validation, await `validate()`, read `getValues<T>()` only if valid and release in `finally`. Handle a changed record before applying asynchronous results.
- Check required and conditional fields, zero/empty values, reset, edit → copy, failed lookups, delayed responses, double confirmation and the outgoing payload. Typecheck in the consuming app.
