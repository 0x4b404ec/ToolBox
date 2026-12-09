import { ArrowUpRight, Command, Info, Palette } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import appIcon from '../../assets/app-icon.png';
import { Button, Card, Toggle } from '../../design/primitives';
import { isAutostartEnabled, setAutostart as applyAutostart } from '../../services/autostart';
import {
  checkAppUpdate,
  installAppUpdate,
  type AvailableUpdate,
} from '../../services/appUpdater';
import {
  AUTHOR_PROFILE,
  PROJECT_ISSUES,
  PROJECT_README,
  PROJECT_RELEASES,
  PROJECT_REPO,
  openExternal,
} from '../../services/externalLinks';
import { readJson, writeJson } from '../../services/storage';
import { ACCENT_OPTIONS, loadAccent, saveAccent, type AccentTheme } from '../../services/theme';
import { formatBuildDate } from '../../services/updates';
import { ToolLayout } from '../../shell/ToolLayout';

export interface SettingsViewProps {
  hotkey: string;
  desktop: boolean;
  onOpenTool: (id: string) => void;
}

const PREFS_KEY = 'prefs';

interface Prefs {
  autostart: boolean;
  clipboardHistory: boolean;
}

const DEFAULT_PREFS: Prefs = { autostart: false, clipboardHistory: true };

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * 设置页。
 *
 * 开机自启的状态以系统为准：进入页面和切换后都重新读取，
 * 否则用户在任务管理器里禁用后，本地 prefs 还会显示「已开启」。
 */
export function SettingsView({ hotkey, desktop, onOpenTool }: SettingsViewProps) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    ...DEFAULT_PREFS,
    ...readJson<Partial<Prefs>>(PREFS_KEY, {}),
  }));
  const [accent, setAccent] = useState<AccentTheme>(() => loadAccent());
  const [autostartBusy, setAutostartBusy] = useState(false);
  const [autostartError, setAutostartError] = useState<string | null>(null);

  const [updateState, setUpdateState] = useState<
    'idle' | 'checking' | 'available' | 'current' | 'installing' | 'error'
  >('idle');
  const [availableUpdate, setAvailableUpdate] = useState<AvailableUpdate | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<{
    downloaded: number;
    total: number | null;
  } | null>(null);

  useEffect(() => {
    if (!desktop) return;

    let cancelled = false;

    void isAutostartEnabled().then((enabled) => {
      if (cancelled || enabled === null) return;

      setPrefs((previous) => {
        const next = { ...previous, autostart: enabled };
        writeJson(PREFS_KEY, next);
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [desktop]);

  const pickAccent = (theme: AccentTheme) => {
    setAccent(theme);
    saveAccent(theme);
  };

  const handleCheck = async () => {
    setUpdateError(null);
    setAvailableUpdate(null);
    setUpdateProgress(null);

    if (!desktop) {
      setUpdateError('浏览器预览不支持应用更新');
      setUpdateState('error');
      return;
    }

    setUpdateState('checking');
    const result = await checkAppUpdate();

    if (result.error) {
      setUpdateError(result.error);
      setUpdateState('error');
      return;
    }

    if (result.update) {
      setAvailableUpdate(result.update);
      setUpdateState('available');
    } else {
      setUpdateState('current');
    }
  };

  const handleInstall = async () => {
    if (!availableUpdate) return;

    setUpdateError(null);
    setUpdateProgress({ downloaded: 0, total: null });
    setUpdateState('installing');

    const result = await installAppUpdate((downloaded, total) => {
      setUpdateProgress({ downloaded, total });
    });

    if (!result.ok) {
      setUpdateError(result.error ?? '更新安装失败');
      setUpdateState('error');
    }
  };

  const update = (patch: Partial<Prefs>) => {
    setPrefs((previous) => {
      const next = { ...previous, ...patch };
      writeJson(PREFS_KEY, next);
      return next;
    });
  };

  const toggleAutostart = async (enabled: boolean) => {
    if (!desktop || autostartBusy) return;

    setAutostartBusy(true);
    setAutostartError(null);

    const accepted = await applyAutostart(enabled);
    const actual = await isAutostartEnabled();

    if (actual !== null) {
      update({ autostart: actual });
      if (actual !== enabled) {
        setAutostartError('系统没有接受这个设置，请检查权限或安全软件。');
      }
    } else if (!accepted) {
      setAutostartError('当前环境不支持开机自启。');
    }

    setAutostartBusy(false);
  };

  const openLink = (event: MouseEvent<HTMLAnchorElement>, url: string) => {
    event.preventDefault();
    void openExternal(url);
  };

  const autostartHint = !desktop
    ? '浏览器预览不支持开机自启'
    : autostartBusy
      ? '正在更新启动项…'
      : prefs.autostart
        ? '已注册到任务管理器启动项'
        : '登录 Windows 后自动启动，可在任务管理器启动项中查看';

  const updateHint =
    !desktop
      ? '浏览器预览不支持应用更新'
      : updateState === 'checking'
        ? '正在检查…'
        : updateState === 'installing'
          ? '正在下载并安装…'
          : updateState === 'available' && availableUpdate
            ? `发现新版本 v${availableUpdate.version}`
            : updateState === 'current'
              ? '已是最新版本'
              : updateState === 'error'
                ? '更新检查失败，可重试'
                : '通过 Release 自动下载并安装新版本';

  const progressText = updateProgress
    ? updateProgress.total
      ? `${formatSize(updateProgress.downloaded)} / ${formatSize(updateProgress.total)}`
      : `已下载 ${formatSize(updateProgress.downloaded)}`
    : '';

  return (
    <ToolLayout title="设置" description="改动即时保存到本地，没有确认按钮。">
      <Card className="settings__card">
        <h2 className="settings__title">
          <Command size={15} aria-hidden />
          启动与唤出
        </h2>

        <div className="settings__row">
          <div>
            <strong>唤出快捷键</strong>
            <span>{desktop ? '全局生效，任何窗口聚焦时都能唤回主窗口' : '浏览器预览不注册全局热键'}</span>
          </div>
          <kbd className="settings__kbd">{hotkey}</kbd>
        </div>

        <div className="settings__row">
          <div>
            <strong>开机自启</strong>
            <span>{autostartHint}</span>
          </div>
          <Toggle
            checked={prefs.autostart}
            onChange={(value) => void toggleAutostart(value)}
            disabled={!desktop || autostartBusy}
          />
        </div>

        {autostartError ? <p className="settings__error">{autostartError}</p> : null}
      </Card>

      <Card className="settings__card">
        <h2 className="settings__title">
          <Info size={15} aria-hidden />
          系统能力
        </h2>

        <div className="settings__row">
          <div>
            <strong>剪贴板历史</strong>
            <span>M2 起生效：后台记录复制的文本，仅存本机</span>
          </div>
          <Toggle
            checked={prefs.clipboardHistory}
            onChange={(value) => update({ clipboardHistory: value })}
          />
        </div>
      </Card>

      <Card className="settings__card">
        <h2 className="settings__title">
          <Palette size={15} aria-hidden />
          外观
        </h2>

        <div className="settings__row">
          <div>
            <strong>主题色</strong>
            <span>只换强调色，布局与灰度层次不动</span>
          </div>
          <div className="settings__accents">
            {ACCENT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="settings__accent"
                data-on={accent === option.id || undefined}
                style={{ background: option.swatch }}
                aria-label={`主题色 ${option.label}`}
                aria-pressed={accent === option.id}
                title={option.label}
                onClick={() => pickAccent(option.id)}
              />
            ))}
          </div>
        </div>

        <div className="settings__row">
          <div>
            <strong>明暗模式</strong>
            <span>暗色需要单独一套灰阶，排在 M3</span>
          </div>
          <kbd className="settings__kbd">浅色</kbd>
        </div>
      </Card>

      <Card className="settings__card settings__about">
        <div className="settings__about-head">
          <img className="settings__about-icon" src={appIcon} alt="ToolBox 图标" width={48} height={48} />
          <div className="settings__about-meta">
            <strong>ToolBox</strong>
            <span>版本 v{__APP_VERSION__}</span>
            <span>© {new Date().getFullYear()} 0x4b404ec</span>
          </div>
        </div>

        <div className="settings__row">
          <div>
            <strong>应用更新</strong>
            <span>{updateHint}</span>
          </div>
          {updateState === 'available' ? (
            <Button variant="primary" size="sm" onClick={handleInstall}>
              下载并安装
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCheck}
              disabled={updateState === 'checking' || updateState === 'installing'}
            >
              {updateState === 'checking' ? '检查中…' : '检查更新'}
            </Button>
          )}
        </div>

        {updateState === 'available' && availableUpdate ? (
          <div className="settings__update">
            <p>
              <strong>发现新版本 v{availableUpdate.version}</strong>
            </p>
            {availableUpdate.date ? (
              <span>发布于 {formatBuildDate(availableUpdate.date)}</span>
            ) : null}
            {availableUpdate.body ? (
              <span className="settings__update-notes">{availableUpdate.body}</span>
            ) : null}
          </div>
        ) : null}

        {updateState === 'installing' ? (
          <div className="settings__update">
            <p>正在下载并安装{availableUpdate ? ` v${availableUpdate.version}` : ''}…</p>
            <span>{progressText || '准备下载…'}</span>
          </div>
        ) : null}

        {updateError ? (
          <div className="settings__update">
            <p className="settings__update-error">更新失败：{updateError}</p>
            <a
              className="settings__link"
              href={PROJECT_RELEASES}
              onClick={(event) => openLink(event, PROJECT_RELEASES)}
            >
              手动下载安装包
              <ArrowUpRight size={13} aria-hidden />
            </a>
          </div>
        ) : null}

        <div className="settings__row">
          <div>
            <strong>帮助文档</strong>
            <span>使用说明与常见问题</span>
          </div>
          <a
            className="settings__link"
            href={PROJECT_README}
            onClick={(event) => openLink(event, PROJECT_README)}
          >
            打开帮助页面
            <ArrowUpRight size={13} aria-hidden />
          </a>
        </div>

        <div className="settings__row">
          <div>
            <strong>源代码</strong>
            <span>在 GitHub 上查看项目</span>
          </div>
          <a
            className="settings__link"
            href={PROJECT_REPO}
            onClick={(event) => openLink(event, PROJECT_REPO)}
          >
            GitHub
            <ArrowUpRight size={13} aria-hidden />
          </a>
        </div>

        <div className="settings__row">
          <div>
            <strong>问题反馈 / 功能建议</strong>
            <span>提交 Issue 说明问题或想法</span>
          </div>
          <a
            className="settings__link"
            href={PROJECT_ISSUES}
            onClick={(event) => openLink(event, PROJECT_ISSUES)}
          >
            提交 Issue
            <ArrowUpRight size={13} aria-hidden />
          </a>
        </div>

        <div className="settings__row">
          <div>
            <strong>作者</strong>
            <span>0x4b404ec</span>
          </div>
          <a
            className="settings__link"
            href={AUTHOR_PROFILE}
            onClick={(event) => openLink(event, AUTHOR_PROFILE)}
          >
            0x4b404ec
            <ArrowUpRight size={13} aria-hidden />
          </a>
        </div>

        <div className="settings__row">
          <div>
            <strong>设计系统</strong>
            <span>查看设计令牌与组件示例</span>
          </div>
          <button
            type="button"
            className="settings__link"
            onClick={() => onOpenTool('design-system')}
          >
            打开
            <ArrowUpRight size={13} aria-hidden />
          </button>
        </div>

        <div className="settings__about-foot">
          <span>提交 {__GIT_COMMIT__}</span>
          <span>构建于 {formatBuildDate(__GIT_DATE__)}</span>
          <span>{desktop ? 'Tauri 桌面壳' : '浏览器预览'}</span>
        </div>
      </Card>
    </ToolLayout>
  );
}
