# 界面规范：shadcn/ui

组件的形状、颜色、圆角、间距全部由 **shadcn/ui 默认主题**决定。我们不再维护自己的色板与控件样式。

## 组件从哪来

| 位置 | 作用 |
| --- | --- |
| `src/components/ui/` | shadcn 组件源码（复制进项目，可直接改）。**唯一的组件实现** |
| `src/design/primitives/` | 适配层：保持我们既有的 API（`variant="primary"` 等），内部调用 shadcn |
| `src/styles/app.css` | Tailwind 引入 + shadcn 主题变量（neutral） |
| `src/styles/tokens.css` | **兼容层**：把 `--surface` / `--text-1` 这些旧名字指向 shadcn 变量，供 shell 与工具页的手写 CSS 使用 |

业务代码（`src/tools/*`、`src/shell/*`）只 import `design/primitives`，不直接碰 `components/ui`。这样以后换组件库只改适配层。

## 主题

默认是 shadcn 的 neutral：`--primary` 接近黑，没有任何彩色。

主题色是**可选项**，通过 `html[data-accent]` 覆盖 `--primary` 一组变量（绿/蓝/紫/琥珀/玫红），设置页可切换。选「默认」时移除该属性，回到 shadcn 原样。

因为 shadcn 组件全部用 `bg-primary` / `text-primary` 这类语义类，换主色不需要动任何组件。

## 三条约束

1. **不要给 shadcn 组件叠加自定义 CSS 类**。两套样式会互相覆盖，谁赢取决于构建顺序，最后没人说得清。要改样式就改 `src/components/ui/` 里的源码。
2. **不要自造控件**。需要新控件先 `npx shadcn@latest add <name>`，Radix 的无障碍与键盘行为不值得自己重新实现一遍。
3. **布局可以用手写 CSS，但只用兼容层的令牌**。颜色、圆角、阴影不许写死。

## 与 shadcn 默认值的差异

只有两处刻意覆盖：

- `[data-slot='dialog-content']` 去掉 `shadow-lg`（纯平）
- 遮罩保持 shadcn 的 `bg-black/50`

其余（按钮高度、输入框描边、focus ring、卡片圆角）全部保持 shadcn 原样。

## 尚未迁移

`Input` / `Textarea` / `Select` / `Radio` 仍是原生实现，只是颜色跟着兼容层走。它们的 API 带插槽与分组语义，换成 Radix 版本需要改所有调用点，排在下一轮。

`src/design/primitives/primitives.css` 里还残留着已被替换控件的旧样式（`.tb-btn`、`.tb-tabs`、`.tb-badge` 等），已不再被引用，下一轮一并删除。
