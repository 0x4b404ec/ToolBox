# ToolBox

Windows 桌面小工具集合。常驻托盘、热键唤出、一个窗口承载多个工具，视觉走极简主义（白底、黑主色、单一蓝色点缀）。

## 当前状态

M2 部分完成。单窗口两态（工具 / 设置）、侧栏、工具注册表就位，可用工具四个：

- **JSON 格式化** —— 即时校验、词法着色、报错定位到行列
- **番茄钟** —— 跨工具继续计时，切走不中断
- **快捷便签** —— 第一行即标题，输入即保存，支持置顶、搜索与桌面浮窗
- **甘特图** —— 任务排期、进度与负责人（可多选），可浮到桌面常驻（与便签共用同一套浮窗外壳）

`src-tauri` 已接入并能出 `toolbox.exe`；托盘、全局热键、开机自启已落地，剪贴板历史排在后续里程碑，进度以 `docs/design/app-shell.md` 的里程碑表为准。

## 运行

```bash
npm install
npm run dev        # http://localhost:1420，查看设计系统验收页
npm run build      # 类型检查 + 生产构建
npm run typecheck  # 只做类型检查
```

## 目录

- `src/shell/` —— 外壳：工具/设置两态、侧栏、工具注册表
- `src/design/` —— 设计令牌与 14 个基础原语，视觉的唯一来源
- `src/tools/` —— 各工具目录；`wip/` 是占位视图，`settings/` 是设置页
- `src/services/` —— 唯一允许接触桌面能力的地方（窗口、热键、持久化）
- `src/pages/` —— 设计系统验收页，作为工具挂在注册表里
- `src/styles/` —— 令牌与全局基线样式
- `docs/` —— 设计与架构文档，入口是 `docs/README.md`

## 发布

本地出包：`npm run build:exe`（`tsc` → `vite build` → `cargo build --release` → NSIS）。带更新器后，本地打包需要 `TAURI_SIGNING_PRIVATE_KEY` 指向私钥文件，否则签名阶段会失败；本机 NSIS 下载仍受网络限制，实际以 CI 产物为准。

版本发布走 GitHub Actions，**打 tag 即触发**：

```bash
git tag v0.3.0
git push origin main --tags
```

发布前需要在仓库 Secrets 里配置：

| Secret | 值 |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | `~/.tauri/toolbox.key` 的完整内容 |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 私钥密码；当前生成的密钥没有密码，可留空 |

工作流 `.github/workflows/release.yml` 会依次：把 tag 号（去掉 `v`）写进 `src-tauri/tauri.conf.json` 的 `version` → `npm ci` → `tauri build --bundles nsis`（产出安装包、`.sig` 与 `latest.json`）→ **直接创建正式 Release**。

三点约定：

- **tag 号必须与语义化版本一致**（`v0.3.0` → `0.3.0`）。版本号只有 tag 一个来源，不手动改 `tauri.conf.json`，免得安装包版本和 tag 对不上。
- **构建成功即公开**。打 tag 之前本地至少跑一次 `npm run build:exe` 并启动确认。
- **第一个带更新器的版本必须手动安装一次**。已安装的 `v0.2.1` 没有 updater，无法自己升级；从下一个版本开始，设置页的「检查更新」才会下载、安装并重启。

更新检查的 endpoint 与安装包都在 `github.com` 域名下，这台机器需要代理才能使用自动更新；失败时设置页会提供手动下载链接。

首次安装可能出现 SmartScreen 警告——安装包没有代码签名，这是预期行为。

## 文档

`docs/README.md` 是索引。改 UI 前读 `docs/design/ui-system.md`，加工具前读 `docs/design/app-shell.md`。
