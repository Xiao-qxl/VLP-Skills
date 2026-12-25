# 路由注册及排错

## 后端菜单的三个名字

| 值 | 示例 | 用途 |
| --- | --- | --- |
| `name` | `FleetBrand` | Vue Router 标识与合并键。保持唯一、稳定 |
| `path` | `/fleet/brand` | 浏览器地址及导航目标 |
| `component` | `fleet/brand/index` | 对应 `src/views/fleet/brand/index.vue`，查找键为 `/fleet/brand/index.vue` |

以下是已存在品牌页的**模拟菜单项**，可用于测试映射，实际名称及父节点以服务端为准。

<!-- vlp-check -->
```ts
import type { RouteRecordStringComponent } from '@vlp/web-base/types';

export const brandMenu = {
  name: 'FleetBrand',
  path: '/fleet/brand',
  component: 'fleet/brand/index',
  meta: { title: 'fleet.brand.title', icon: 'mdi:tag-multiple' },
} satisfies RouteRecordStringComponent;
```

1. Web-Base 的 `src/index.ts` 在启动时重置注册表，先注册基座页面，再执行插件。VConn 的 `src/index.ts` 在 `registerAgvApp()` 中分别注册页面、路由和语言包。注册页面加载器本身不会增加菜单。
2. VConn 的 `src/runtime/page-glob.ts` 优先使用非空的 `virtual:vlp-page-glob/vconn-web`，为空才取本地 `import.meta.glob`。在开发环境新增文件后，先检查虚拟清单与 Vite 的 `platformPackages`，必要时重启开发服务。注意目录大小写和使用正斜杠。
3. Web-Base 的 `src/router/normalize-page-map.ts` 将 glob 键转成 `/fleet/brand/index.vue`。后端解析会剥掉开头的相对路径和 `views`，补齐 `.vue`。`fleet/brand` 不会自动补 `/index`。明确的历史别名可以映射到同一加载器，参考产品已有的 `Brand.vue` 与 `brand/list.vue`。避免把任意菜单字符串拼到动态 import。
4. `src/router/access.ts` 经 `/system/sysPermission/getUserPermissionByToken` 获取 `menu` 和 `codeList`。普通后端叶子页面默认开启缓存，外链和 iframe 除外。`BasicLayout`、`IFrameView`、`layouts/RouteView` 和 `layouts/default/index` 走布局映射。外链交给现有 `menu-url-routes.ts` 处理，保留其约定的变量替换范围。

## 插件路由

VConn 的 `src/router/modules/fleet.ts` 当前导出空数组，文件中的注释仅供参考。Web-Base 初始化偏好时设置 `backend`，随后允许部署配置覆盖。`getPluginRoutes()` 同时包含个人中心、收件箱和插件路由，故后端模式也可能按 `mixed` 合并。不要只看 `fleet.ts` 推断最终路由。

下面演示独立的、按角色提供的监控预览入口。组件由调用方提供，可传懒加载函数。只有新插件有独立入口时才需要这个工厂，现有 VConn 产品路由可直接放入已注册的数组中。示例路径不代表线上菜单。

<!-- vlp-check -->
```ts
import type { AppPlugin } from '@vlp/web-base';
import type { RouteRecordRaw } from 'vue-router';

export function monitorPreview(
  component: NonNullable<RouteRecordRaw['component']>,
  role: string,
): AppPlugin {
  const routes: RouteRecordRaw[] = [{
    name: 'FleetMonitorPreview',
    path: '/fleet/monitor-preview',
    component,
    meta: {
      title: 'fleet.map.monitor',
      authority: [role],
      hideInMenu: true,
      keepAlive: true,
    },
  }];
  return ctx => ctx.registerRouteModules(routes);
}
```

- 静态路由的 `meta.authority` 匹配用户角色。`hideInMenu` 只控制显示。操作权限来源包括 `codeList`，应按现有 `v-access:code` 或 CRUD `access` 约定消费。确认服务端同样校验权限。
- 混合模式按同层 `name` 递归合并，后端提供主体，插件可补充标题、图标和排序。新增同路径不同名的记录可能出现重复入口。标题优先用实际存在的语言键，避免在模块初始化时提前调用 `$t`。
- Web-Base 的 `src/router/routes/core.ts` 是核心路由，`src/router/routes/modules` 是基座动态模块。默认后端路径没有理由把产品页面写入核心路由。产品按需使用自己的注册入口。
- 仪表盘有现成覆盖规则。部署设置 `window.__VLP_CONFIG__.dashboard.dataUrl` 时，VConn 移除对应首页加载器，让基座数据看板生效。

## 从故障现象定位

| 现象 | 优先核查 |
| --- | --- |
| 侧栏没有入口 | 角色实际拿到的菜单树、隐藏父节点、`hideInMenu`、插件是否注册、路由是否被角色过滤 |
| 标题正确但渲染 404 | 控制台 `route component is invalid` 后的查找键、目录大小写和实际加载器。检查同名覆盖 |
| 出现 403 | 角色与 `menuVisibleWithForbidden`、服务端返回的限制。不要把受限页面改成公开入口 |
| 开发可用，部署后刷新 404 | `VITE_ROUTER_HISTORY`、`VITE_BASE`、宿主静态资源路径和 history 回退，区分服务器 404 与应用内兜底页 |
| 标签、选中项或标题不对 | `name`、`activePath`、缓存、`meta.title` 的本地词条和混合路由元数据。VConn 默认关闭 tabbar |

用真实消费包进行一次生产构建，检查新页面是否进入构建清单。在本地模拟授权菜单时，同时断言目标组件内容，单独断言 URL 无法发现已渲染的兜底页面。
