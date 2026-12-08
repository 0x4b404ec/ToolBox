/**
 * 更新检查。
 *
 * 只做「有没有更新」的查询，不做下载与替换——那部分交给 Tauri 的 updater 插件，
 * 它需要签名密钥与已发布的 latest.json，见 docs/design/app-shell.md 的「更新」一节。
 *
 * 数据源是 GitHub 的公开 API，未登录时限流 60 次/小时，够手动检查用。
 */

const REPO = '0x4b404ec/ToolBox';
const API = `https://api.github.com/repos/${REPO}`;

export interface CommitInfo {
  sha: string;
  date: string;
  message: string;
}

export interface ReleaseInfo {
  tag: string;
  url: string;
  publishedAt: string;
}

export interface UpdateCheck {
  currentCommit: string;
  latestCommit: CommitInfo | null;
  latestRelease: ReleaseInfo | null;
  /**
   * 本地构建与远端 HEAD 的关系：
   * behind = 远端更新；ahead = 本地有未推送的提交；same = 一致；unknown = 无法判断
   */
  relation: 'behind' | 'ahead' | 'same' | 'unknown';
  error: string | null;
}

interface GithubCommit {
  sha: string;
  commit: { message: string; committer: { date: string } };
}

interface GithubRelease {
  tag_name: string;
  html_url: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (response.status === 403) {
    throw new Error('GitHub 接口限流，请稍后再试');
  }

  if (!response.ok) {
    throw new Error(`GitHub 返回 ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function checkForUpdates(): Promise<UpdateCheck> {
  const base: UpdateCheck = {
    currentCommit: __GIT_COMMIT__,
    latestCommit: null,
    latestRelease: null,
    relation: 'unknown',
    error: null,
  };

  try {
    const commits = await getJson<GithubCommit[]>('/commits?per_page=1');
    const head = commits[0];

    // 发布列表里会混着草稿，未认证时草稿不可见，这里只取已发布的
    const releases = await getJson<GithubRelease[]>('/releases?per_page=5');
    const published = releases.find((release) => !release.draft && !release.prerelease);

    const latestCommit: CommitInfo | null = head
      ? { sha: head.sha.slice(0, 7), date: head.commit.committer.date, message: head.commit.message.split('\n')[0] }
      : null;

    const latestRelease: ReleaseInfo | null = published
      ? { tag: published.tag_name, url: published.html_url, publishedAt: published.published_at }
      : null;

    return {
      ...base,
      latestCommit,
      latestRelease,
      relation: compareCommits(latestCommit),
    };
  } catch (error) {
    return { ...base, error: error instanceof Error ? error.message : '检查失败' };
  }
}

/**
 * 只比 sha 不够：本地比远端新时 sha 也不一样，会误报「有新提交」。
 * 所以按提交时间判断方向，构建号未知时不做判断。
 */
function compareCommits(latest: CommitInfo | null): UpdateCheck['relation'] {
  if (!latest || __GIT_COMMIT__ === 'unknown' || !__GIT_DATE__) return 'unknown';
  if (latest.sha === __GIT_COMMIT__) return 'same';

  const remoteTime = new Date(latest.date).getTime();
  const localTime = new Date(__GIT_DATE__).getTime();
  if (Number.isNaN(remoteTime) || Number.isNaN(localTime)) return 'unknown';

  return remoteTime > localTime ? 'behind' : 'ahead';
}

export function formatBuildDate(iso: string): string {
  if (!iso) return '未知';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
}
