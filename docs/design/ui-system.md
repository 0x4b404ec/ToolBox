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

三处刻意覆盖：

- **按钮与输入框是胶囊形**：`rounded-full`，输入框高度 40，按钮 40/32。这是设计稿的形态，shadcn 默认是 `rounded-md`
- **图标按钮**用 `variant="outline"` + `rounded-2xl`（带描边的圆角方块，不是透明按钮）
- **按钮变体**：`primary` 黑底白字、`secondary` 浅灰填充、`tertiary` 纯文字、`destructive` 浅红底红字（覆盖 shadcn 默认的实心红——删除动作不该比主操作更抢眼）
- **Select** 下拉支持 `label` 分组标题，结构是 Group + Label + Item
- `[data-slot='dialog-content']` 去掉 `shadow-lg`（纯平）

其余（描边色、focus ring、hover 行为、卡片圆角）全部保持 shadcn 原样。

## 焦点样式

shadcn 组件自带 `focus-visible:ring`，所以 `base.css` 的全局黑描边只兜底**没有 data-slot 的原生元素**。否则胶囊输入框外面会套一个方角黑框，和设计稿的柔和环冲突。

## 全部原语都是 shadcn

12 个原语全部基于 shadcn：Button / Card / Badge / Tabs / Switch / Checkbox / Dialog / Input / Textarea / Select / RadioGroup，以及我们自己的 StatCard / EmptyState（纯布局，无交互）。

其中两个的适配层做了额外转换：

- **Select**：保留 `<option>` 写法，适配层转成 `SelectTrigger + SelectContent + SelectItem`；回调从原生 `onChange` 改成 `onValueChange`，不再伪装成 ChangeEvent。
- **Radio**：Radix 的语义是「一组一个 value」，所以取消了单体的 `checked/onChange`，直接透出 `RadioGroup` / `RadioGroupItem`。

## 待清理

`src/design/primitives/primitives.css` 里还留着已被替换控件的旧样式（`.tb-btn`、`.tb-tabs`、`.tb-badge`、`.tb-toggle`、`.tb-check`、`.tb-radio`、`.tb-modal`、`.tb-field` 等）。它们已经不被任何组件引用，属于死代码，删除前需要确认没有工具页在复用其中的类名。
