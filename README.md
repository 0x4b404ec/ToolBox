# ToolBox

Windows 桌面小工具集合。常驻托盘、热键唤出、一个窗口承载多个工具，视觉走新拟态（Neumorphism）风格。

## 当前状态

M1a 完成：一个窗口的三态外壳（唤出面板 / 工具 / 设置）、命令面板、工具注册表、14 个基础原语。全部可在浏览器里跑通。

未接入 `src-tauri`（本机缺 Rust 工具链），因此托盘、跨焦点的全局热键、无边框拖动尚未验证，见 `docs/design/app-shell.md` 的「待办前置条件」。

## 运行

```bash
npm install
npm run dev        # http://localhost:1420，查看设计系统验收页
npm run build      # 类型检查 + 生产构建
npm run typecheck  # 只做类型检查
```

## 目录

- `src/shell/` —— 外壳：窗口三态状态机、唤出面板、侧栏、工具注册表
- `src/design/` —— 设计令牌与 14 个基础原语，视觉的唯一来源
- `src/tools/` —— 各工具目录；`wip/` 是占位视图，`settings/` 是设置页
- `src/services/` —— 唯一允许接触桌面能力的地方（窗口、热键、持久化）
- `src/pages/` —— 设计系统验收页，作为工具挂在注册表里
- `src/styles/` —— 令牌与全局基线样式
- `docs/` —— 设计与架构文档，入口是 `docs/README.md`

## 文档

`docs/README.md` 是索引。改 UI 前读 `docs/design/ui-system.md`，加工具前读 `docs/design/app-shell.md`。
