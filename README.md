# VLP Skills 2.1

`VLP-Skills` 是 VLP-Web/VConn-Web 的 Agent Skills 源仓库。技能正文遵循开放的 [Agent Skills 规范](https://agentskills.io/specification)，同一份 `SKILL.md` 可供 Codex、Claude Code、Cursor 和 GitHub Copilot 使用。

平台专用文件只用于界面或安装适配。例如 `agents/openai.yaml` 是 Codex/OpenAI 的可选元数据，不影响其他 Agent 读取技能。

本版包含 11 个技能，按 `@vlp/web-base@1.0.13-beta.57` 验证。2.1 新增接口、国际化、路由与页面风格四个技能。实际可用能力取决于业务项目解析到的安装包。联调时先确认包路径和 `exports`，发布前用独立安装的包复测。较早的 `beta.52` 发布包没有 `./auth` 入口，也缺少本版的表单回填保护和 `ready` 状态。

## 目录结构

```text
VLP-Skills/
  skills-manifest.json
  scripts/
    install-skills.mjs
    validate-skills.mjs
    validate-examples.mjs
    check-locales.test.mjs
  vlp-crud/
    SKILL.md
    agents/
      openai.yaml
    references/
      crud-patterns.md
    scripts/
      check-crud.mjs
      check-exports.mjs
  vlp-popup/
    SKILL.md
    agents/openai.yaml
    references/popup-patterns.md
  vlp-form/
    SKILL.md
    agents/openai.yaml
    references/form-patterns.md
  vlp-table/
    SKILL.md
    agents/openai.yaml
    references/table-patterns.md
  vlp-icon/
    SKILL.md
    agents/openai.yaml
    references/icon-usage.md
  vlp-data-view/
    SKILL.md
    agents/openai.yaml
    references/data-view-patterns.md
  vlp-layout/
    SKILL.md
    agents/openai.yaml
    references/layout-patterns.md
  vlp-api/
    SKILL.md
    agents/openai.yaml
    references/api-patterns.md
  vlp-i18n/
    SKILL.md
    agents/openai.yaml
    references/i18n-patterns.md
    scripts/check-locales.mjs
  vlp-router/
    SKILL.md
    agents/openai.yaml
    references/router-patterns.md
  vlp-theme/
    SKILL.md
    agents/openai.yaml
    references/theme-patterns.md
```

`VLP-Skills` 是唯一维护源。项目或个人技能目录中的内容由安装器复制生成，不要直接修改生成副本。

## 安装

### 从 GitHub 下载

在业务仓库根目录克隆技能仓库：

```text
git clone https://github.com/Xiao-qxl/VLP-Skills.git VLP-Skills
```

然后执行项目级安装：

```text
node VLP-Skills/scripts/install-skills.mjs --agent all --scope project
```

项目级安装统一写入 `.agents/skills`，四类 Agent 共享一份副本。也可以安装到个人目录：

```text
node VLP-Skills/scripts/install-skills.mjs --agent codex --scope user
node VLP-Skills/scripts/install-skills.mjs --agent claude,cursor,copilot --scope user
```

更新已安装技能时增加 `--force`。使用 `--skill vlp-crud` 可只安装指定技能，使用 `--workspace <path>` 可明确指定项目根目录。

默认个人目录如下：

| Agent | 个人技能目录 |
| --- | --- |
| Codex | `$CODEX_HOME/skills`，未设置时为 `~/.codex/skills` |
| Claude Code | `~/.claude/skills` |
| Cursor | `~/.cursor/skills` |
| GitHub Copilot | `~/.copilot/skills` |

安装后新开 Agent 会话；部分客户端需要重新加载窗口才能刷新技能列表。

也可以使用支持 Agent Skills 的标准工具从 Git 仓库安装，例如 `npx skills add <repository>` 或 `gh skill install <repository> <skill>`。团队默认仍使用仓库内 Node 安装器，以保证私有仓库和离线环境下行为一致。

例如使用标准 Skills CLI：

```text
npx skills add Xiao-qxl/VLP-Skills --skill vlp-crud
```

## 使用

技能可由 Agent 根据 `description` 自动选择，也可以按客户端支持的方式显式调用：

```text
使用 vlp-crud，基于 /fleet/station 新建站点管理 CRUD 页面。
```

`vlp-crud` 会先读取项目实体、API 和相邻页面，再按 `useCrudPage + CrudPage + typed schema + API adapter` 生成或重构页面。

当前技能覆盖：

| Skill | 适用场景 |
| --- | --- |
| `vlp-crud` | 标准管理页、查询分页、增删改查、适配器、权限、有效性、导入导出 |
| `vlp-layout` | 主子表的目录、左右、上下、行内展开布局，自定义明细和独立分隔条 |
| `vlp-data-view` | 卡片、标签、看板、时间轴、独立目录、CRUD 视图切换 |
| `vlp-popup` | 实体编辑面板、模态框、抽屉、异步回填、提交锁定、关闭守卫 |
| `vlp-form` | Schema 表单、校验、动态字段、远程/字典选项、值转换 |
| `vlp-table` | Antdv 自定义表格、可编辑单元格、已初始化的 VXE Grid 和代理查询 |
| `vlp-icon` | Iconify、本地 SVG、Iconfont、统一尺寸与可访问性 |
| [`vlp-api`](vlp-api/SKILL.md) | 请求封装、标准响应与直接 JSON、主子表参数、分页适配、上传下载 |
| [`vlp-i18n`](vlp-i18n/SKILL.md) | 语言包归属、远程 UI 词条、动态翻译、中英文键与占位符检查 |
| [`vlp-router`](vlp-router/SKILL.md) | 后端菜单与组件映射、插件路由、角色权限、路由合并与 403/404 排查 |
| [`vlp-theme`](vlp-theme/SKILL.md) | 自定义页面风格、页面级标题栏和面板、主题变量、明暗模式与窄屏适配 |

标准业务管理页优先 `vlp-crud`。一套数据切换表格和看板时配合 `vlp-data-view`，选中父记录后加载独立明细时配合 `vlp-layout`。需要精细控制单元格或分页时使用 `vlp-table`，并先检查宿主是否完成 VXE 初始化。模态框或抽屉内的复杂表单可同时使用 `vlp-popup` 和 `vlp-form`。

新建业务页时，`vlp-api` 核对接口，`vlp-router` 确认菜单和页面的对应关系，`vlp-i18n` 处理可切换的文案。`vlp-theme` 负责与同类页面对齐。已有设计稿、品牌图形或专用地图工具时，优先保留这些区域的特征，共用操作栏、控件、间距和状态反馈。

例如可以直接提出以下需求。

> 使用 $vlp-theme 对照现有监控页统一新页面的标题、工具栏和表格，保留我画的设备状态图，检查中英文、深色主题和窄屏。

> 使用 $vlp-api、$vlp-router 和 $vlp-i18n 为车型查询接入已有接口和后端菜单，按品牌过滤，补齐中英文并核对无权限场景。

## 判断 Skill 是否触发

不同 Agent 的界面提示不同，没有一个跨客户端统一的触发标记。可通过以下方式确认：

1. 新开会话后，在 Agent 的 Skills 列表或斜杠命令列表中确认目标技能存在。
2. 显式调用技能是最确定的方式；例如 Codex 可使用 `$vlp-form`，支持斜杠技能的客户端可使用 `/vlp-form`。
3. 自动触发测试时，使用下面的提示词，并要求 Agent 先报告采用的 Skill：

```text
请先说明本任务将使用的 skill 名称，再审查当前 CRUD 页面是否符合项目规范，不要修改代码。
```

4. 检查执行行为：触发后 Agent 应读取 `references/crud-patterns.md`，检查实体/API/相邻页面，并建议或运行 `scripts/check-crud.mjs`。只给出通用 Vue CRUD 建议通常表示技能没有加载。

技能的 `description` 是自动触发依据。修改或新安装技能后，应新开会话或重新加载客户端再测试。

## 验证

验证所有技能的结构、引用、可移植性和脚本语法：

```text
node VLP-Skills/scripts/validate-skills.mjs
```

在包含 `VLP-Web-Base`、`VConn-Web` 的工作区根目录运行以下检查。两个项目均需安装依赖，基座需已构建。

```text
node VLP-Skills/scripts/validate-examples.mjs --workspace .
```

该命令检查基座与消费端包的公开导出和页面共享样式类，再提取清单中所有技能带有 `<!-- vlp-check -->` 标记的完整 TypeScript 或 Vue 示例，使用 VConn 的 `vue-tsc` 和项目配置编译。临时文件仅写入 VConn 的 `.tmp`，结束后清理。示例不会发起业务请求。更新参考资料时，将标记单独写在完整代码块上一行。每个技能至少保留一段可独立编译的示例。

按项目检查静态语言包。省略命名空间时会比较两个语种下的全部顶层 JSON 文件。检查器报告缺失、空文案和简单占位符差异。远程词条及切换效果需在应用中核对。

```text
node VLP-Skills/vlp-i18n/scripts/check-locales.mjs VConn-Web/src/locales/langs
node VLP-Skills/vlp-i18n/scripts/check-locales.mjs VLP-Web-Base/src/locales/langs crud personal
node --test VLP-Skills/scripts/check-locales.test.mjs
```

检查 CRUD 页面：

```text
node VLP-Skills/vlp-crud/scripts/check-crud.mjs --workspace . <target>
node VLP-Skills/vlp-crud/scripts/check-crud.mjs --workspace . <target> --typecheck
```

省略 `--workspace` 时，检查器从当前目录向上查找 `VLP-Web-Base` 和 `VConn-Web`。运行 `--help` 可查看完整参数。

## 维护约定

- 任务型工作流、生成步骤和按需参考资料放在 Skill 中。
- 项目长期约束、架构说明和协作进度放在根目录 `AGENTS.md`、`HANDOFF.md` 或 `docs` 中。
- `SKILL.md` 保持精简，详细示例进入 `references`，确定性检查进入 `scripts`。
- 核心正文不得依赖某个 Agent 的专用工具、绝对路径或安装目录结构。
- 更新技能后运行结构、示例和 CRUD 检查，再用 `--force` 刷新已安装副本。个人共享目录 `~/.agents/skills` 可用 `--scope project --workspace <用户主目录>` 指向该目录，已有的代理目录链接可继续使用。
