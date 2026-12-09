import { isDesktop } from './desktop';

/**
 * 应用自动更新（Tauri 官方 updater）。
 *
 * 只负责检查和安装：检查走 tauri.conf.json 里配置的 latest.json endpoint，
 * 安装时下载签名过的安装包并交给系统安装器。Windows 上安装阶段 Tauri 会
 * 自动退出应用，所以调用方不要在安装后继续假设页面还活着。
 */
export interface AvailableUpdate {
  version: string;
  date: string | null;
  body: string | null;
}

export interface UpdateCheckResult {
  update: AvailableUpdate | null;
  error: string | null;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : '更新检查失败';
}

export async function checkAppUpdate(): Promise<UpdateCheckResult> {
  if (!isDesktop()) {
    return { update: null, error: '浏览器预览不支持应用更新' };
  }

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: 15000 });

    if (!update) return { update: null, error: null };

    return {
      update: {
        version: update.version,
        date: update.date ?? null,
        body: update.body ?? null,
      },
      error: null,
    };
  } catch (error) {
    return { update: null, error: messageOf(error) };
  }
}

export async function installAppUpdate(
  onProgress: (downloaded: number, total: number | null) => void,
): Promise<{ ok: boolean; error: string | null }> {
  if (!isDesktop()) {
    return { ok: false, error: '浏览器预览不支持应用更新' };
  }

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: 15000 });
    if (!update) return { ok: false, error: '没有可用更新' };

    let downloaded = 0;
    let total: number | null = null;

    await update.downloadAndInstall((event) => {
      switch (event.event) {
        case 'Started':
          total = event.data.contentLength ?? null;
          onProgress(0, total);
          break;
        case 'Progress':
          downloaded += event.data.chunkLength;
          onProgress(downloaded, total);
          break;
        case 'Finished':
          onProgress(downloaded, total);
          break;
      }
    });

    // Windows 安装阶段会退出进程；能走到这里通常是其他平台，再显式重启
    const { relaunch } = await import('@tauri-apps/plugin-process');
    await relaunch();
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}
