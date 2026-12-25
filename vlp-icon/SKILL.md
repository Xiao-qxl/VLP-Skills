---
name: vlp-icon
description: Choose, render and troubleshoot icons (图标) in VLP-Web and VConn-Web. Use for VlpIcon, Iconify names, local SVGs, Iconfont registration, action icons, menu metadata and accessible icon buttons.
---

# VLP Icon

Identify the renderer before choosing an icon.

- **Feature templates and slots** use `VlpIcon` from `@vlp/web-base/icons`. Prefer names such as `ant-design:reload-outlined` or a registered `svg:download`.
- **CRUD actions** take string icons. Use built-in operations such as `'refresh'` when their behavior fits. Give custom actions distinct keys and labels.
- **Navigation** uses `VbenIcon` in the standard menu. Choose an Iconify name or a registered SVG for `icon` and `activeIcon`. The product's Iconfont registration applies to `VlpIcon`.
- **Component-valued APIs** can receive exported components such as `DownOutlined` from `@vlp/web-base/icons`.

Keep Iconfont registration in the product plugin. Reuse the shared renderer in business pages and avoid introducing parallel icon libraries or script loaders.

Read [icon usage](references/icon-usage.md) for checked examples, registration and fallback behavior. Verify the glyph in its actual renderer, including selected menu state. Give icon-only controls a localized accessible name and retain keyboard focus feedback.
