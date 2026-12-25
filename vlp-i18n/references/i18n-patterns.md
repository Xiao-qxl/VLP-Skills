# 语言资源与切换

## 选择资源层

| 文案来源 | 编辑位置或排查入口 | 机制 |
| --- | --- | --- |
| 产品功能 | VConn 的 `src/locales/langs/{zh-CN,en-US}/` | `fleet.json` 内的 `brand.title` 对应 `fleet.brand.title`。已有 `fleet`、`fleetLogin`、`mapEditor` 等 |
| 基座业务 | Web-Base 的 `src/locales/langs/{zh-CN,en-US}/` | `crud.json`、`system.json` 等由 `scripts/build-base-locales.mjs` 生成到构建产物。改源文件后按基座构建流程刷新 |
| 通用组件 | Web-Base 的 `runtime-src/packages/locales/src/langs/` | 内置 `common`、`ui` 等。增减文件时检查 `locale-modules.ts` 的生成脚本，再构建、同步 runtime |
| 服务端 UI 词条 | Web-Base 的 `src/locales/index.ts` | `/sys/mlang/queryUiLanguagePack` 接收 `zh_CN` 或 `en_GB`，返回的点分键展开到 `ui.*`。远程请求失败时可能只剩静态文案 |

VConn 的 `src/runtime/locale-glob.ts` 优先选非空虚拟模块，否则取本地 glob。键统一成 `./langs/<locale>/<file>.json`，`src/index.ts` 通过 `loadLocalesMapFromDir` 和插件的 `registerLocaleMap` 注册。文件名已经是命名空间，JSON 内不要再包同名一层。新增文件优先平铺。子目录会进入捕获的文件名，斜杠不会自动变成点。

内置消息先装入。应用消息按基座、产品插件、远程结果的顺序做顶层展开，再合入内置消息。不同插件的同名顶层键也会被后注册的覆盖。避免为单个新字段创建会覆盖整组基座文案的同名文件。旧页面用了 `ui.brandName`，先查远程包再决定是否复用。业务自有词条需要离线可用时使用产品命名空间。

## 渲染时取词

下例复用当前两套语言包的真实键。`{0}` 接收列表参数，`{reason}` 接收具名对象。`$te` 可检查当前语言下可选键是否存在，不能用返回值是否非空来推断 `$t` 是否命中。

<!-- vlp-check -->
```ts
import { $t, $te } from '@vlp/web-base/locales';
import type { CrudTableColumn } from '@vlp/web-base/crud';

export const brandColumn: CrudTableColumn<{ brandName: string }> = {
  dataIndex: 'brandName',
  title: () => $te('ui.brandName') ? $t('ui.brandName') : $t('fleet.brand.name'),
};
export const pageTotal = (count: number) => $t('crud.pagination.total', [count]);
export const invalidSvg = (reason: string) =>
  $t('mapEditor.legacyImport.invalidSvg', { reason });
```

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@vlp/web-base/locales';

const props = defineProps<{ total: number }>();
const { t } = useI18n();
const summary = computed(() => t('crud.pagination.total', [props.total]));
</script>

<template>
  <div class="vlp-page-bar">
    <h1 class="vlp-page-title">{{ t('fleet.brand.title') }}</h1>
    <span class="vlp-monitor-meta">{{ summary }}</span>
  </div>
</template>
```

只接受字符串的控件用响应式配置或明确的刷新钩子，避免语言切换时重建表单丢失编辑值。路由使用 `meta: { title: 'fleet.brand.title' }`，在菜单和浏览器标题渲染时取词。排查同语言热更新时留意 `loadLocaleMessages` 对当前语言的提前返回，重新进入应用验证新加载器。

## 静态检查

在本技能目录执行以下命令，路径替换成目标项目的实际目录。省略命名空间检查全部顶层 JSON，指定时使用文件名去掉 `.json` 的部分。

```sh
node scripts/check-locales.mjs "VConn-Web目录/src/locales/langs"
node scripts/check-locales.mjs "Web-Base目录/src/locales/langs" crud personal
```

脚本比较两边的键、非空字符串和简单命名或数字占位符集合，参数在句子中可以换序。它不判断翻译质量、复杂消息语法、远程词条和动态拼接的 key。检查失败先核对具体键与文件归属，单独记录任务范围外的既有问题。
