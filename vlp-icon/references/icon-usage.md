# Icon usage

## Feature controls

Use an accessible label on the control and hide the decorative glyph from assistive technology. This component emits a refresh request and lets its parent own the loading state.

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { Button as AButton, Tooltip as ATooltip } from 'antdv-next';
import { VlpIcon } from '@vlp/web-base/icons';
import { useI18n } from '@vlp/web-base/locales';

const props = defineProps<{ loading: boolean }>();
const emit = defineEmits<{ refresh: [] }>();
const { t } = useI18n();
</script>

<template>
  <ATooltip :title="t('common.refresh')">
    <AButton
      type="text"
      :aria-label="t('common.refresh')"
      :disabled="props.loading"
      @click="emit('refresh')"
    >
      <VlpIcon
        icon="ant-design:reload-outlined"
        :size="16"
        :spin="props.loading"
        aria-hidden="true"
      />
    </AButton>
  </ATooltip>
</template>
```

Numeric `size` becomes pixels and strings such as `1rem` are preserved. Use `color` for a specific color. The wrapper applies its CSS rotation when `spin` is off. Keep text for unfamiliar commands and status changes.

## CRUD actions

The built-in `'refresh'` action already supplies an icon, translation and loading indicator. For additional operations, use a distinct key and a string icon. Supply the translated label when building the actions and refresh it on locale changes.

<!-- vlp-check -->
```ts
import type { CrudToolbarAction } from '@vlp/web-base/crud';
import { ref } from 'vue';

export function toolbarActions(
  syncLabel: string,
  syncRecords: () => Promise<void>,
): CrudToolbarAction[] {
  const syncing = ref(false);
  return [
    'refresh',
    {
      key: 'sync',
      icon: 'ant-design:sync-outlined',
      label: syncLabel,
      disabled: () => syncing.value,
      async onClick({ model }) {
        if (syncing.value) return;
        syncing.value = true;
        try {
          await syncRecords();
          await model.fetchList();
        } finally {
          syncing.value = false;
        }
      },
    },
  ];
}
```

For a protected operation set the action's own `access` to the application's permission code. Keep the pending flag in the owning page if other controls can trigger the same request.

## Source and renderer checks

| Source | Example | What to verify |
| --- | --- | --- |
| Iconify | `ant-design:search-outlined` | The collection and icon are available in the target environment. |
| Local SVG | `svg:download` | The SVG loader registered the file's basename. |
| Product Iconfont | `iconfont:icon-qiyeweixin3` | A registered product script contains the exact symbol ID after the prefix. |
| Component | `DownOutlined` | The component is exported by `@vlp/web-base/icons` and the receiving API accepts components. |

### Local SVG and Iconfont

The shared SVG loader reads `runtime-src/packages/icons/src/svg/icons` in Web-Base. For example, `download.svg` becomes `svg:download`. Check that the installed package includes the asset and the app loads its registration.

VConn already calls `registerVlpIconfont` from `@vlp/web-base/icons` in `registerAgvApp()` in `src/index.ts`. For another product, supply its approved script URL or URL array once through `registerVlpIconfont({ scriptUrl })` at the application boundary. Verify the network request and the registered symbol before copying an ID. Keep per-page scripts and `createFromIconfontCN` out of feature components.

### Menus and fallback

The standard menu picks `activeIcon || icon` for a selected item and passes the result to `VbenIcon`. For example, use `ant-design:folder-outlined` and `ant-design:folder-open-outlined`. The menu sends ordinary non-empty names to Iconify, bypassing the product's `iconfont:` handling. Check both states after changing menu metadata.

`VlpIcon` handles the `iconfont:` prefix itself. When the product has no registered Iconfont component, `fallback` can display a default icon. It cannot detect a missing symbol in an already registered script. A misspelled non-empty Iconify name also bypasses the empty-icon fallback.
