import { Showcase } from './pages/Showcase';

/**
 * 目前只有 M0 的设计系统验收页。
 * M1 接入窗口三态（launcher / tool / settings）后，这里换成 shell 的路由出口。
 */
export default function App() {
  return <Showcase />;
}
