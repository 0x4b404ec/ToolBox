# AGENTS.md

> 项目专属规则。通用约定见全局 `~/.config/opencode/AGENTS.md`，此处不重复。

## 概览

Windows 桌面小工具集合。常驻托盘、热键唤出、单窗口承载多工具。

当前状态：单窗口两态（工具 / 设置）外壳、注册表、四个可用工具（JSON 格式化、番茄钟、快捷便签、甘特图）都已打通；`src-tauri` 已建，能构建出可运行的 `toolbox.exe`。托盘、全局热键、右键菜单已落地，单实例与真实浮窗验证仍待做——进度以 `docs/design/app-shell.md` 的里程碑表为准，不要在别处另记一份。

## 技术栈与版本约束

| 项 | 版本 | 说明 |
| --- | --- | --- |
| React | 19.x | 不引入状态库，先用 `useState` + 路由级 props |
| TypeScript | 5.9 | `strict` + `noUnusedLocals` 全开，禁止用 `any` 绕检查 |
| Vite | 6.x | **不要升到 7/8**：本机 Node 为 20.10.0，Vite 7+ 要求 20.19+ |
| @vitejs/plugin-react | 4.7.0 | 固定版本，5.x 要求 Node 20.19+ |
| 样式 | 手写 CSS + CSS 变量 | 不用 Tailwind，理由见 `docs/design/app-shell.md` 决策记录 |
| 图标 | lucide-react | 线宽统一 1.75，不混用其他图标集 |
| 组件库 | shadcn/ui（new-york） | Tailwind v4 + Radix。组件源码在 `src/components/ui/`，业务层用 `src/design/primitives/` 的适配层包装 |
| 样式 | Tailwind v4 + CSS 变量 | 布局用工具类；设计令牌仍在 `tokens.css`，shadcn 的语义变量指向我们的令牌 |
| Tauri | 2.13 / Rust 1.100 | 桌面壳。VS Build Tools 2026 与 rustup 已就位，`npm run build:exe` 可出包 |

## 硬性约束

1. **颜色、圆角、阴影、间距一律引用 `src/styles/tokens.css` 的变量。** 唯一例外是色板展示页里必须显示十六进制值的地方，需加注释说明。
2. **层级只用 `primitives.css` 里的五个类**（raised-1 / raised-2 / inset / flat / list），不新增第六档。它们现在是「填充 + 描边」的语义，不再是阴影。
3. **全站不加阴影**（包括弹窗与浮窗），层次只用 1px 描边与背景差。
4. **选中态 = `--accent-soft` 底 + `--accent` 文字**，不做左侧色条、不做整块实色填充。
5. **主按钮用 `--primary`（间接指向主题色）**，主题色只做强调、不铺大面积；语义色只在状态提示里出现。
6. **`src/tools/` 下不允许出现 `invoke()`**，跨进程调用只能走 `src/services/`。
7. **`--text-3` 不承载正文**，只做提示与占位符。
8. **桌面能力必须经 `src/services/` 且先用 `isDesktop()` 门禁。** 直接在组件里 `import('@tauri-apps/api/...')` 执行，会让浏览器预览整页崩掉。
9. **工具的懒加载组件必须按 id 缓存**（见 `AppShell.tsx` 的 `lazyCache`）。在 render 里直接调 `lazy()` 会导致每次重渲染都重挂载工具视图。
10. **多窗口共享的数据必须先汇聚到模块级 store 再广播**，组件里不许直接读写 `localStorage`。便签已有多窗口场景，绕过 store 就会互相覆盖。
11. **`scripts/*.ps1` 必须保持纯 ASCII。** Windows PowerShell 5.1 把无 BOM 的 UTF-8 当 ANSI 读，任何中文注释都会让脚本解析失败。
12. **禁止用 Shell 做含中文的批量替换。** `Get-Content -Raw` 在 5.1 下按 ANSI 读，会把 UTF-8 注释写成乱码（本项目踩过一次，回滚了 5 个文件）。中文改动只用编辑工具。
13. **交互组件优先用 shadcn**（`src/components/ui/`），业务层只写适配层（`src/design/primitives/`）保持对外 API 不变；不要给 shadcn 组件再叠一层既有 CSS 类，两套样式会互相覆盖。
14. **主题色变量叫 `--brand`**，不要用 `--accent`——后者是 shadcn 的「悬停底色」，语义不同。

## 校验命令

提交前至少跑 `npm run build`（内含 `tsc --noEmit`）。只改 CSS 也必须跑，因为构建会校验样式引用。

## 文档

入口 `docs/README.md`。改视觉先读 `docs/design/ui-system.md`，加工具或动窗口行为先读 `docs/design/app-shell.md`。行为、接口、目录结构变化必须同步回填，不留在对话里。
