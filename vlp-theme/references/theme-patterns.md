# 风格对照与 Vue 示例

## 先按任务找参照

| 页面类型 | 参照源 | 对齐点 |
| --- | --- | --- |
| 业务管理 | VConn `src/views/fleet/brand/index.vue` 和 Web-Base `src/crud/components/CrudPage.vue` | 查询区、工具栏、表格和分页沿用组件。只定制需要变化的单元格、表单和明细 |
| 监控或统计 | Web-Base `src/views/monitor/redis/index.vue`、`src/views/monitor/server/index.vue` | 标题和刷新在同一栏，指标、图表、表格按任务分区 |
| 地图与工作台 | VConn `src/views/fleet/map/index.vue` 和同目录 `components/MapList.vue` | 页面级页签、列表面板和按钮与产品一致。画布内保留地图比例、站点语义色和工具交互 |
| 单页编辑或资料 | Web-Base `src/views/_core/profile/index.vue` | 适当限制正文宽度，沿用表单标签、校验、按钮与反馈样式 |

全屏、登录、数据大屏可以有独立构图。用户提供另一种风格时，先找出需要保留的识别元素，例如品牌插画、深色场景或图例色。把这些元素留在内容区域。普通页面无需照搬登录页的背景、装饰与字号。新需求明确要求改变整个产品主题时，再评估全局偏好和其他页面的影响。

## 可复用样式

基座 `src/bootstrap.ts` 加载 `@vlp/web-base/styles`、`styles/preset-app` 和 `styles/antdv-next`，`src/app.vue` 负责 ConfigProvider、语言、明暗和紧凑模式。VConn 的 `src/main.ts` 还加载 `src/styles/tailwind-source.css`。检查真实样式入口，避免在每个页面重复引入全局样式。

以下为 beta.53 的共享样式，具体数值以已安装的 `@vlp/web-base/styles/antdv-next` 为准。使用这些类即可继承后续调整，数值用于判断偏差。

| 用途 | 类与当前行为 |
| --- | --- |
| 内容容器 | `Page` 提供应用内边距。独立滚动的工作区用 `auto-content-height`，按布局内容高度扣除页头页尾。沿高度链设置 `min-height: 0`，指定唯一主要滚动区域 |
| 垂直分组 | `vlp-page-stack` 单列网格，组间距 8px |
| 顶部操作栏 | `vlp-page-bar` 两端排列，最小高度 48px，内边距 8px 14px，支持换行。若已用 `Page` 标题或 CRUD 标题，不重复放置同级标题 |
| 标题、辅助文字 | `vlp-page-title` 15px、600、行高 22px。`vlp-monitor-meta` 14px、行高 22px，使用次要文字色 |
| 内容面板 | `vlp-page-panel` 提供背景、8px 圆角和内描边。普通面板按内容补内边距，监控表格用 `vlp-monitor-table`。避免多层相同边框和阴影 |
| 页面级页签 | `vlp-page-tabs` 加在 Antdv Tabs 根节点。页签最小高度 44px。表单和弹窗中的局部页签保留其原有密度 |
| 指标与图表 | `vlp-monitor-grid` 默认四列，低于 1000px 时两列。叠加 `vlp-monitor-charts` 后为两列转单列。普通指标在极窄宽度需要单列时再局部处理 |

正文用 `hsl(var(--foreground))`，次要文字用 `hsl(var(--muted-foreground))`，分隔线用 `hsl(var(--border))`，表面用 `hsl(var(--card))`，交互强调用 `hsl(var(--primary))`。相应工具类有 `text-foreground`、`text-muted-foreground`、`border-border`、`bg-card` 和 `text-primary`。这些颜色变量保存的是 HSL 分量。成功、警告和危险可用 `--success`、`--warning`、`--destructive`，同时提供文字或符号说明。

浅色页面的共享面板和表格已有专门的背景层次，深色由 `.dark` 与语义变量控制。勿把截图里的浅色十六进制值移植为全局常量。主题偏好可被 `public/config.js` 中的 `window.__VLP_CONFIG__.preferences` 覆盖。局部样式问题不要改部署配置。工具类需能被构建扫描到，动态颜色宜用静态类映射或局部变量。

## 自定义品牌页

示例让页面接管展示，父组件提供列表、加载状态和刷新行为。标题栏、空态、状态标签和反馈使用已有实现。自定义部分只定义行布局与分隔，具名插槽可放置用户指定的品牌图形。若这个页面还要维护实体，优先在 CRUD 的视图或明细插槽中复用这些片段。

<!-- vlp-check -->
```vue
<script setup lang="ts">
import { Page } from '@vlp/web-base/common-ui';
import { $t } from '@vlp/web-base/locales';
import { Badge, Button, Empty, Spin } from 'antdv-next';

interface Brand { id: string; brandName: string; isValid: 0 | 1 }
defineProps<{ rows: Brand[]; loading: boolean }>();
const emit = defineEmits<{ refresh: [] }>();
</script>

<template>
  <Page auto-content-height>
    <div class="vlp-page-stack">
      <header class="vlp-page-bar">
        <h1 class="vlp-page-title">{{ $t('fleet.brand.title') }}</h1>
        <Button :loading="loading" @click="emit('refresh')">
          {{ $t('common.refresh') }}
        </Button>
      </header>
      <section class="vlp-page-panel brand-list" :aria-busy="loading">
        <Spin :spinning="loading">
          <ul v-if="rows.length" class="brand-list__rows">
            <li v-for="row in rows" :key="row.id" class="brand-list__row">
              <slot name="mark" :record="row" />
              <span class="brand-list__name">{{ row.brandName }}</span>
              <Badge
                :status="row.isValid === 1 ? 'success' : 'default'"
                :text="row.isValid === 1 ? $t('common.enabled') : $t('common.disabled')"
              />
            </li>
          </ul>
          <Empty v-else-if="!loading" :description="$t('common.noData')" />
          <div v-else class="vlp-monitor-meta">{{ $t('crud.view.loading') }}</div>
        </Spin>
      </section>
    </div>
  </Page>
</template>

<style scoped>
.brand-list { min-width: 0; padding: 12px 14px; }
.brand-list__rows { padding: 0; margin: 0; list-style: none; }
.brand-list__row { display: flex; align-items: center; gap: 8px; padding-block: 8px; }
.brand-list__row + .brand-list__row { border-top: 1px solid hsl(var(--border)); }
.brand-list__name { min-width: 0; flex: 1; overflow-wrap: anywhere; }
</style>
```

## 独立指标区

父组件传入已翻译标题，数值 0 应保留。共享网格已有卡片内边距、等宽数字和单位样式。窄侧栏按容器宽度收缩，保留原页面的响应式行为。

<!-- vlp-check -->
```vue
<script setup lang="ts">
interface Metric { id: string; label: string; value: number | null; unit?: string }
defineProps<{ metrics: Metric[] }>();
</script>

<template>
  <div class="metric-region">
    <dl class="vlp-monitor-grid">
      <div v-for="metric in metrics" :key="metric.id" class="vlp-page-panel">
        <dt>{{ metric.label }}</dt>
        <dd>
          {{ metric.value ?? '—' }}
          <small v-if="metric.value != null && metric.unit">{{ metric.unit }}</small>
        </dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.metric-region { container-type: inline-size; overflow-wrap: anywhere; }
.metric-region dl { margin: 0; }
@container (width < 720px) {
  .metric-region dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (width < 420px) {
  .metric-region dl { grid-template-columns: minmax(0, 1fr); }
}
</style>
```

## 验收自定义风格

- 在同一套偏好下交替打开参照页与目标页。核对内容起点、标题基线、操作栏、间距和首屏数据量。先排查多套容器、重复 padding 和硬编码高度。
- 试浅色、深色及不同主色。检查选中、焦点、禁用、弹层、空数据、加载和失败。正文、边框和图例在不同底色上要清楚，文字说明保留。
- 试桌面、窄分栏和手机宽度，切换中英文，输入长标识。工具栏可换行，表格或画布内部滚动，页面本身不能被撑宽。若差异是用户要求的特定样式，说明保留位置及其与共享风格的衔接。
