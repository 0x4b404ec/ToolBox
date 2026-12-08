# ToolBox

Windows 桌面小工具集合。常驻托盘、热键唤出、一个窗口承载多个工具，视觉走新拟态（Neumorphism）风格。

## 当前状态

M0 完成：设计系统与组件验收页。Tauri 外壳尚未接入（本机缺 Rust 工具链，见 `docs/design/app-shell.md` 的「待办前置条件」）。

## 运行

```bash
npm install
npm run dev        # http://localhost:1420，查看设计系统验收页
npm run build      # 类型检查 + 生产构建
npm run typecheck  # 只做类型检查
```

## 目录

- `src/design/` —— 设计令牌与 14 个基础原语，视觉的唯一来源
- `src/pages/` —— 页面。目前只有 M0 的验收页
- `src/styles/` —— 令牌与全局基线样式
- `docs/` —— 设计与架构文档，入口是 `docs/README.md`

## 文档

`docs/README.md` 是索引。改 UI 前读 `docs/design/ui-system.md`，加工具前读 `docs/design/app-shell.md`。
