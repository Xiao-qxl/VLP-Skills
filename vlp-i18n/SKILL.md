---
name: vlp-i18n
description: 为 VLP-Web、VConn-Web 做国际化、多语言适配和中英文缺词排查。覆盖 $t、useI18n、语言包、ui.* 远程文案、路由标题、CRUD 延迟翻译、占位符一致性与运行时切换。
---

# VLP I18n

先追踪目标文字由哪一层提供。沿用附近已存在且含义一致的 key，产品业务文案通常在产品自己的语种目录维护。领域数据、ID、接口字段和权限码保持原值。

1. 找到渲染处、命名空间和加载路径。查看[语言资源与切换示例](references/i18n-patterns.md)区分 runtime、Web-Base、产品插件和服务端 `ui.*`。新文案同步补齐 `zh-CN`、`en-US` 的键、结构和插值参数。
2. 在业务层从 `@vlp/web-base/locales` 使用 `$t`、`$te` 或 `useI18n`。模板、computed 和事件处理函数在使用时取译文。支持 `CrudText` 的字段传 getter。插件路由 `meta.title` 存 key。检查按钮、校验、空状态、提示、可访问名称和页签标题。
3. 在本技能目录执行 `node scripts/check-locales.mjs <项目的语言根目录> [命名空间...]`。根目录直接包含两个语种目录。脚本只读检查静态 JSON，参数详见参考文档。从 Web-Base beta.56 起，两个仓库的发布流程从 quick 级别开始就会检查 VConn-Web 的中英文词条。
4. 实际切换中英文再切回，检查当前页面与缓存页面。验证长文本、数字 0、远程包不可用和重新加载。区分缺词、未注册、覆盖和过早求值，避免用硬编码文案掩盖问题。
