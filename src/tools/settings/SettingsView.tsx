import { Command, Info, Palette } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Toggle } from '../../design/primitives';
import { readJson, writeJson } from '../../services/storage';
import { ACCENT_OPTIONS, loadAccent, saveAccent, type AccentTheme } from '../../services/theme';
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
            <span>{desktop ? '全局生效，其他窗口聚焦时也能唤起' : '浏览器预览下只在本页内有效'}</span>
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
        <h2 className="settings__title">关于</h2>

        <div className="settings__row">
          <div>
            <strong>ToolBox 0.1.0</strong>
            <span>运行时：{desktop ? 'Tauri' : '浏览器预览'}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => onOpenTool('design-system')}>
            设计系统
          </Button>
        </div>
      </Card>
    </ToolLayout>
  );
}
