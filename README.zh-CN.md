# Antigravity Slash Palette（命令面板）

[English README](./README.md)

面向 **Google Antigravity** 的双栏斜杠命令与插件导航面板（MCP App）。支持按插件分组浏览、跨插件模糊搜索（词边界与使用频次加权）、不限数量置顶，以及多指令组合草稿栏。

## 核心特性

- **零构建即装即用**：服务端 `server/index.mjs` 仅依赖 Node.js 内置模块（零第三方依赖），前端已打包为单文件 `ui/dist/app.html`。
- **自动收敛侧边栏**：自动将 Google Workspace 套件、独立自定义技能与单命令插件合并分组，并保持固定排序不跳动。
- **智能模糊搜索**：支持按命令名、原始命令、描述与来源名检索，对词边界命中和高频命令自动加权。
- **多指令草稿栏**：默认连续点选多条指令生成可交互胶囊，悬停胶囊可一键定位（`⌖`）到原列表或移除（`✕`），补充参数后 `Ctrl+Enter` 一起发送。
- **多种点击模式**：支持「先填入草稿（默认）」「直接发送」「附加到下条消息」「仅复制」自由切换。
- **完整键盘导航**：`↑↓` 选择、`←→` / `Tab` 切栏、`Enter` 执行、`Esc` 关闭。
- **不限数量置顶与来源隐藏**：所有置顶命令完整展示在 **Frequent**，不常用来源可随时隐藏并从折叠抽屉恢复。

## 安装方式

直接将仓库克隆到 Antigravity 的插件目录即可使用，无需执行 `npm install` 或编译：

**macOS / Linux：**
```bash
git clone https://github.com/1999zzz/antigravity-slash-palette.git ~/.gemini/config/plugins/slash-palette
```

**Windows (PowerShell)：**
```powershell
git clone https://github.com/1999zzz/antigravity-slash-palette.git "$env:USERPROFILE\.gemini\config\plugins\slash-palette"
```

克隆完成后重载 Antigravity，即可在侧边栏或全局入口打开 **Slash Palette**。

## 本地开发

需要 **Node.js 20+** 与 **pnpm**：

```bash
pnpm install          # 安装前端开发与测试依赖
pnpm test             # 运行 Vitest 单元测试
npx tsc -b            # TypeScript 类型检查
pnpm run build:mcp    # 重新打包单文件 UI -> ui/dist/app.html
pnpm dev              # 在浏览器中预览独立组件 Demo
```

## 路线图（欢迎共建）

当前 **v0.1.0** 先行开源，欢迎提 Issue 或 PR 一起完善后续里程碑：

- **M2 — 进阶效率**
  - 自定义 Prompt 片段（支持 `{{param}}` 占位符填写）
  - 命令别名（如 `cr` → `/requesting-code-review`）
  - 自定义分组 / 收藏夹
- **M3 — 扩展发现与统计**
  - 自动发现本地 MCP Server 的 Prompts（`~/.gemini/antigravity/mcp/*`）
  - 扫描工作区 `.agent/skills`、内置技能，以及只读展示 Rules / Subagents
  - 本地使用频次统计视图
- **多语言**：界面内置中英文切换（i18n）

贡献方式请参考 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 开源协议

[MIT](./LICENSE)
