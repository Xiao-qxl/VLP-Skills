# Form patterns

## Choose the schema

Inside Web-Base, `src/adapter/form` specializes component props for the registered controls. In a bootstrapped VConn feature, import `useVbenForm`, `z` and `type VbenFormSchema` from `@vlp/web-base/common-ui/form`. The broader `@vlp/web-base/common-ui` entry also re-exports `VbenFormProps`. Do not copy a Web-Base source alias into a consumer or repeat `setupVbenForm` in a page.

| Concern | Automatic CRUD | Standalone or custom panel |
| --- | --- | --- |
| Field type | `CrudFormField<T>` from `@vlp/web-base/crud` | `VbenFormSchema` |
| Field key | `field` | `fieldName` |
| Required | `required: true` or CRUD rules | `rules: 'required'`, `'selectRequired'` or a `z` schema |
| Defaults and conversion | `defaultValue`, `transformIn`, `transformOut`, `modes` | `defaultValue`, explicit mapping in and out |
| Layout | `form.wrapperClass`, `form.panelClass`, field `formItemClass` | `wrapperClass`, `commonConfig`, `layout`, field `formItemClass` |

With `createStandardCrudSchema<T>({...})`, pass `title` and `formFields` at the top level. `form` may set `display`, `panelClass`, `wrapperClass` or `headerSwitchField`. Only the lower-level `defineCrudSchema<T>()({...})` uses `drawer.form.fields` directly. Keep automatic form submission with `CrudPage`.

## Standalone VConn form

The parent passes a promise-returning save function. It also owns the choice of API, identifiers and request error feedback. The schema follows runtime locale changes.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Button } from 'antdv-next';
import { useVbenForm, type VbenFormSchema } from '@vlp/web-base/common-ui/form';
import { $t } from '@vlp/web-base/locales';

interface Values {
  stationCode: string;
  isValid: 0 | 1;
}

const props = defineProps<{ save: (values: Values) => Promise<void> }>();
const emit = defineEmits<{ 'save-error': [reason: unknown] }>();
const busy = ref(false);
const schema = computed<VbenFormSchema[]>(() => [
  {
    component: 'Input',
    componentProps: { allowClear: true, maxlength: 64 },
    fieldName: 'stationCode',
    label: $t('ui.stationCode'),
    rules: 'required',
  },
  {
    component: 'DictSelect',
    componentProps: { dictKey: 'isValid', stringToNumber: true },
    defaultValue: 1,
    fieldName: 'isValid',
    label: $t('ui.isValid'),
    rules: 'selectRequired',
  },
]);

const [Form, formApi] = useVbenForm({
  schema: schema.value,
  layout: 'vertical',
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  showDefaultActions: false,
});
watch(schema, next => formApi.setState({ schema: next }));

async function submit() {
  if (busy.value) return;
  busy.value = true;
  try {
    const { valid } = await formApi.validate();
    if (!valid) return;
    await props.save(await formApi.getValues<Values>());
  } catch (error) {
    emit('save-error', error);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Form />
  <Button type="primary" :loading="busy" @click="submit">{{ $t('common.confirm') }}</Button>
</template>
```

`schema.value` is a snapshot. Use the watcher above for computed schemas, or provide a reactive options object whose `schema` reference changes. `useCrudFormPanel` already synchronizes schema and title.

## Controls and model values

| Task | Registered controls and handling |
| --- | --- |
| Text | `Input`, `InputPassword`, `Textarea`, `Mentions`, `AutoComplete`. `TextContentEditor` supports `richText`, `minHeight` and `rows`. |
| Number | `InputNumber` with `min`, `max` or `precision`, `Slider`, `Rate`. Keep codes that can start with zero as text. |
| Local options | `Select`, `Checkbox`, `CheckboxGroup`, `Radio`, `RadioGroup`, `Switch`, `Cascader`, `TreeSelect` |
| Remote options | `ApiSelect`, `ApiTreeSelect`, `ApiCascader` with the endpoint's `api`, `resultField`, `labelField` and `valueField`. Check the result after request interception. |
| Dictionary | `DictSelect` reads `dictKey`. The old `dictCode` conversion only applies to the legacy CRUD alias. Confirm the dictionary exists and test edit values against returned option types. |
| Date/time | `DatePicker`, `RangePicker`, `TimePicker` |
| Other | `Upload`, `IconPicker`, `Divider`, `Space`, `DefaultButton`, `PrimaryButton` |

The form adapter uses `value` by default, `checked` for `Checkbox`, `Radio` and `Switch`, and `fileList` for `Upload`. Map the resulting upload entries to the identifiers or URLs the endpoint expects. Verify previews, removal and failed uploads.

## Dependencies and conversion

Use `dependencies: { triggerFields: ['kind'], if: values => values.kind === 'advanced', required: values => values.kind === 'advanced' }` on a dependent field. `if` removes its DOM. `show` retains the DOM and hides it. Use `disabled`, `rules` or `componentProps` in the same object for other reactions. Omit stale hidden values explicitly if the API rejects them. Use `z` refinements or a submit-time check for cross-field rules.

- In a manual editor, wait for mount, call `await formApi.resetForm()`, map the current record, then `await formApi.setValues(values)`. Use `??` to preserve zero and false. `setValues` filters unknown fields by default. Keep a stable record or generation across awaits, including validation.
- For a custom entity editor in beta.57, `useCrudFormPanel` handles reset, validation, the submit lock and stale results. Use `beforeReset(record, isCurrent, signal)` for async options and check `isCurrent()` before writing to refs. Pass the signal to requests in both hooks. Return normalized values from `mapRecord(record, signal)`. For a manual refill, await `resetValues(record)` to skip `beforeReset`. Keep extra controls disabled while `!ready || submitting`. A new CRUD form can save while a previous list refresh is still pending. Avoid binding its submit lock to list loading. A failed lookup must not silently erase existing assignments. Closing a persistent editor invalidates pending validation even when it reopens in the same tick.
- Standalone `fieldMappingTime: [['period', ['start', 'end'], 'YYYY-MM-DD HH:mm:ss']]` replaces the range with two request fields in `getValues()`. For `arrayToStringFields: ['roleIds']`, the runtime joins arrays and splits strings. Normalize incoming selections to arrays and verify the outgoing representation once.
- The panel helper limits `formOptions` to `layout`, `commonConfig` and `wrapperClass`. Put other conversions in `mapRecord` and `onSubmit`. Keep the form mounted while loading so the form API can initialize.
