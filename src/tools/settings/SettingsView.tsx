import { Command, Info, Palette } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Toggle } from '../../design/primitives';
import { readJson, writeJson } from '../../services/storage';
import { ACCENT_OPTIONS, loadAccent, saveAccent, type AccentTheme } from '../../services/theme';
import { checkForUpdates, formatBuildDate, type UpdateCheck } from '../../services/updates';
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

/**
 * 设置页。
 *
 * 暂未实现的能力（开机自启、剪贴板监听）仍然允许提前勾选，
 * 但每行都写明「何时生效」——让用户设定意图，好过给一个看起来能点、
 * 实际什么都没发生的假开关。
 */
export function SettingsView({ hotkey, desktop, onOpenTool }: SettingsViewProps) {
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    ...DEFAULT_PREFS,
    ...readJson<Partial<Prefs>>(PREFS_KEY, {}),
  }));
  const [accent, setAccent] = useState<AccentTheme>(() => loadAccent());

  const pickAccent = (theme: AccentTheme) => {
    setAccent(theme);
    saveAccent(theme);
  };

  const [checking, setChecking] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheck | null>(null);

  const handleCheck = async () => {
    setChecking(true);
    const result = await checkForUpdates();
    setUpdateInfo(result);
    setChecking(false);
  };

  const update = (patch: Partial<Prefs>) => {
    setPrefs((previous) => {
      const next = { ...previous, ...patch };
      writeJson(PREFS_KEY, next);
      return next;
    });
  };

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
            <span>M1.1 接入 autostart 插件后按此设置生效</span>
          </div>
          <Toggle checked={prefs.autostart} onChange={(value) => update({ autostart: value })} />
        </div>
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

      <Card className="settings__card">
        <h2 className="settings__title">
          <Info size={15} aria-hidden />
          版本与更新
        </h2>

        <div className="settings__row">
          <div>
            <strong>ToolBox {__APP_VERSION__}</strong>
            <span>
              提交 {__GIT_COMMIT__} · 构建于 {formatBuildDate(__GIT_DATE__)}
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={handleCheck} disabled={checking}>
            {checking ? '检查中…' : '检查更新'}
          </Button>
        </div>

        {updateInfo?.error ? <p className="settings__error">检查失败：{updateInfo.error}</p> : null}

        {updateInfo && !updateInfo.error ? (
          <div className="settings__update">
            {updateInfo.relation === 'behind' && updateInfo.latestCommit ? (
              <>
                <p>
                  <strong>有新提交</strong> {updateInfo.latestCommit.sha} · {updateInfo.latestCommit.message}
                </p>
                <span>提交时间 {formatBuildDate(updateInfo.latestCommit.date)}</span>
              </>
            ) : updateInfo.relation === 'ahead' ? (
              <p>本地领先远端（{updateInfo.currentCommit} 未推送）</p>
            ) : updateInfo.relation === 'same' ? (
              <p>已是最新构建（{updateInfo.currentCommit}）</p>
            ) : (
              <p>无法比较：本地构建缺少提交信息</p>
            )}

            {updateInfo.latestRelease ? (
              <span>
                最新发布 {updateInfo.latestRelease.tag} · {formatBuildDate(updateInfo.latestRelease.publishedAt)}
              </span>
            ) : (
              <span>还没有已发布的版本（CI 产物默认是草稿）</span>
            )}
          </div>
        ) : null}

        <div className="settings__row">
          <div>
            <strong>运行时</strong>
            <span>{desktop ? 'Tauri 桌面壳' : '浏览器预览'}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => onOpenTool('design-system')}>
            设计系统
          </Button>
        </div>
      </Card>
    </ToolLayout>
  );
}
