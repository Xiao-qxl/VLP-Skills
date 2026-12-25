# 请求与适配器

## 请求入口和返回值

在 VConn 查 `src/api` 和目标功能附近的封装。在 Web-Base 查 `src/api/request.ts` 与 `runtime-src/packages/effects/request/src/request-client/preset-interceptors.ts`。当前产品的 `public/config.js` 提供生产接口前缀，开发期另查 `vite.config.ts` 代理。相同前缀只拼一次。

在 beta.58 中，登录成功后认证模块会调用 `fetchUserInfo()`，把用户信息接口返回的 `sysAllDictItems` 写入字典仓库。补查失败时登录流程仍会继续。若首次登录后下拉框为空，先检查这次请求、字典数据和组件的 `dictKey`，避免在每个页面重复请求用户信息。

| 后端契约 | 选项 | 泛型 T 表示的内容 |
| --- | --- | --- |
| 标准 `{ code: 200, result: ... }` | 默认 `responseReturn: 'data'` | 已解包的 `result`，调用处无需再读 `.result` 或 `.data` |
| 独立服务直接返回 JSON | `responseReturn: 'body'` | 整个响应体，跳过标准业务码判断 |
| 需要响应头、状态等 | `responseReturn: 'raw'` | 包含 `data`、`headers` 等的完整响应 |
| 二进制导出 | `responseType: 'blob'` | 默认拦截器返回 Blob，核对类型和错误体后再保存 |

`baseRequestClient` 只有基础 URL，缺少业务拦截器。`@vlp/web-base/request` 提供底层请求工具。普通业务继续用已有 `requestClient`。不要在组件中重复生成认证头、签名或错误弹窗。GET 的参数对象可能由拦截器补入 `_t`，用新对象隔离响应式查询条件。

以下为现有接口的只读用法。接入时优先复用 `src/components/MapWorkspace/useMaintenanceSession.ts` 和 `src/api/cad-import.ts` 内的定义。

<!-- vlp-check -->
```ts
import { requestClient } from '@vlp/web-base/api/request';

interface LayoutRow { id: string; mapId: string }
interface StorageUsage { jobCount: number; totalBytes: number }

export function listLayouts(mapId: string) {
  return requestClient.get<LayoutRow[]>('/fleet/layout/listAll', {
    params: { mapId },
  });
}

export function readCadStorage() {
  return requestClient.get<StorageUsage>('/fleet/cad-import/jobs/storage', {
    responseReturn: 'body',
  });
}
```

- GET、DELETE 的第二个参数是配置，查询参数放在 `{ params: { id } }`。POST、PUT 的第二个参数是请求体，第三个才是配置。只有查询参数时把请求体传为 `undefined`。路径片段中的动态 ID 单独编码。
- `requestClient.upload(url, { file }, config)` 构造 multipart。若服务要求其他字段名，用已有封装或显式构造 FormData。CAD 任务的超时、查询串与直接 JSON 返回值只适用于该服务。
- 模拟 200 业务失败、超时、空结果。直接返回 JSON 的服务若也有业务状态字段，按该服务契约判断。不要把失败吞成空列表，或对可能产生重复数据的写操作做盲目重试。

## CRUD 对接

按接口开放能力。车型查询只需要 `list`，下例在每个父记录的明细工厂中捕获其品牌 ID。调用前排除未选中状态。

<!-- vlp-check -->
```ts
import { createRequestCrudApiAdapter } from '@vlp/web-base/crud';

interface ModelRow { id: string; brandId: string; modelName: string }

export function modelsForBrand(brandId: string) {
  return createRequestCrudApiAdapter<ModelRow>(
    { list: '/fleet/model/list' },
    { contextParams: { brandId } },
  );
}
```

- `createCrudUrls(prefix)` 会推导增删改、复制、导入导出与查重地址。只读或非标准接口宜显式列出支持的地址。默认新增 POST、更新 PUT，`requestMethod.create/update` 可按契约切换。`copy` 用 PUT，单删和批删分别用 `id` 和逗号拼接的 `ids`。
- `useCrudPage` 以 `page`、`pageSize` 管理分页，并在请求中补 `pageNo`、`column`、`order`。核对实际查询参数后再用 `transformQuery` 改名或裁剪，导出也会用到它。
- `createRequestCrudApiAdapter` 识别数组、`records` 或 `items`，也检查内层 `result`。用 `listDataFieldCandidates` 和 `listTotalField` 指定其他字段。可用的服务端总数优先，包括 0，缺失才退回行数。分页接口缺少总数时应核对契约。
- 写入依次执行 `appendPayload`、`transformPayload`，再叠加 `fixedParams`、`contextParams`、`requestParams(action)`，后者覆盖同名值。列表、删除、导入和导出也会收到相应的上下文参数。查重参数另配。共享子表用稳定的父 ID 控制 `load.enabled` 和 `load.watch`。
- 自有 API 函数、嵌套分页或特殊协议用 `createCrudApiAdapter` 显式映射。已有 `list` 方法的对象会被当作完整适配器，直接返回 `{ rows, count }` 会破坏页面约定。

下面演示把已有查询函数适配为标准列表。`rows/count` 仅代表这个示例的输入契约。

<!-- vlp-check -->
```ts
import { createCrudApiAdapter, type CrudQuery } from '@vlp/web-base/crud';

interface Row { id: string; name: string }
interface Query extends CrudQuery { keyword?: string }
interface Params { offset: number; limit: number; keyword?: string }
interface Result { rows: Row[]; count: number }

export function adaptSearch(search: (params: Params) => Promise<Result>) {
  return createCrudApiAdapter<Row, Query, Params, Result>({
    list: search,
    mapListQuery: ({ page, pageSize, keyword }) => ({
      offset: (page - 1) * pageSize, limit: pageSize, keyword,
    }),
    mapListResult: ({ rows, count }) => ({ items: rows, total: count }),
  });
}
```
