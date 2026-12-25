---
name: vlp-popup
description: Build or review VLP-Web and VConn-Web modals, drawers and custom CRUD form panels. Use for 弹窗, 抽屉, useCrudFormPanel, useVbenModal, useVbenDrawer, controlled or connected components, async confirmation, stale data and close guards.
---

# VLP Popup

Check the installed `@vlp/web-base` version and identify which component owns visibility, record identity and saving. Read [popup patterns](references/popup-patterns.md) for a custom entity editor, guarded drawer and connected component conventions.

| Workflow | Use |
| --- | --- |
| Standard CRUD add, edit or copy | `createStandardCrudSchema` with `formFields` and `form.display`. Let `CrudPage` render and submit its automatic editor. |
| Entity editor with custom options, fields or header | `useCrudFormPanel` from `@vlp/web-base/crud`. In CRUD, render it through `#form-drawer` and return the promise from the slot's `submit` callback. |
| Independent dialog, detail drawer, dirty guard or nested workflow | `useVbenModal` or `useVbenDrawer` from `@vlp/web-base/common-ui`. Render the returned component once and drive it through its API. A simple destructive confirmation can use the established `Modal.confirm` convention. |

- Choose a modal for a short task or a drawer for longer work that benefits from page context. Use `CRUD_POPUP_SIZES` for entity panel width and form columns. `draggable` is modal-only.
- In a controlled panel, publish visibility changes from `onOpenChange`. If a guard can refuse closure, call `api.close()` first. Keep the parent open until the change is confirmed.
- In beta.58, `useCrudFormPanel` blocks early confirmation and ignores obsolete results. Check `isCurrent()` before side effects in `beforeReset`, and gate extra controls on `ready` and `submitting`.
- For bespoke flows, prevent reentry before the first asynchronous step, release locks in `finally` and retain edits on failure. Never close a reopened panel from an older operation.
- Verify mask click, Escape, cancellation, guard rejection, slow initialization, A → B switches with late A results, double confirmation during validation, failed save, retry and reopen.
