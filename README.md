# ToolBox

Windows 桌面小工具集合。常驻托盘、热键唤出、一个窗口承载多个工具，视觉走新拟态（Neumorphism）风格。

## 当前状态

M2 部分完成。外壳三态（唤出面板 / 工具 / 设置）、命令面板、工具注册表就位，可用工具四个：

- **JSON 格式化** —— 即时校验、词法着色、报错定位到行列
- **番茄钟** —— 跨工具继续计时，切走不中断
- **快捷便签** —— 第一行即标题，输入即保存，支持置顶、搜索与桌面浮窗
- **甘特图** —— 任务排期、进度与负责人（可多选），可浮到桌面常驻（与便签共用同一套浮窗外壳）

尚未接入 `src-tauri`（本机缺 Rust 工具链），托盘、全局热键、剪贴板历史都排在 M1b，进度以 `docs/design/app-shell.md` 的里程碑表为准。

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
- `scripts/` —— 安装期系统集成脚本，目前是桌面右键菜单的注册与卸载
- `src/pages/` —— 设计系统验收页，作为工具挂在注册表里
- `src/styles/` —— 令牌与全局基线样式
- `docs/` —— 设计与架构文档，入口是 `docs/README.md`

## 文档

`docs/README.md` 是索引。改 UI 前读 `docs/design/ui-system.md`，加工具前读 `docs/design/app-shell.md`。
