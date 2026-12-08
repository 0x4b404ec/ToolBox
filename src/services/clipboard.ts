/**
 * 复制到系统剪贴板。
 *
 * 优先用 Clipboard API，失败时退回临时 textarea + execCommand：
 * WebView2 里 clipboard.writeText 会因窗口未聚焦、权限策略等原因抛错，
 * 而这条兜底路径在 Chromium 内核上一直有效。execCommand 虽已废弃，
 * 但作为「主路径失败后」的降级手段比让用户手动重选文本要好。
 */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 落到兜底路径
    }
  }

  return copyViaTextarea(text);
}

function copyViaTextarea(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-1000px';
  area.style.opacity = '0';

  document.body.appendChild(area);
  area.focus();
  area.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  document.body.removeChild(area);
  return copied;
}
