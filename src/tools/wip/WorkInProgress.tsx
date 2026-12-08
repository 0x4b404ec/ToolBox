import { Wrench } from 'lucide-react';
import { EmptyState } from '../../design/primitives';
import type { ToolProps } from '../../shell/registry';

/**
 * 所有 wip 工具共用的占位视图。
 * 存在的意义是把「外壳 → 注册表 → 懒加载 → ToolProps 注入」这条链路先跑通，
 * M2 替换工具本体时不用再动壳。
 */
export default function WorkInProgress({ title }: ToolProps) {
  return (
    <div className="tb-fill-center">
      <EmptyState
        icon={<Wrench size={22} />}
        title={`${title}还在队列里`}
        description="外壳、路由与懒加载已经跑通。工具本体按 M2 的顺序补：JSON 格式化 → 剪贴板历史 → 番茄钟。"
      />
    </div>
  );
}
