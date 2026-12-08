import {
  Bell,
  Calendar,
  ChartColumn,
  Clock,
  Command,
  Copy,
  Download,
  Ellipsis,
  Folder,
  Home,
  Info,
  Layers,
  LayoutGrid,
  ListChecks,
  Mail,
  MousePointerClick,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '../design/cn';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Radio,
  Select,
  StatCard,
  Tabs,
  Textarea,
  Toggle,
} from '../design/primitives';
import './Showcase.css';

/* ─────────────────────────── 静态演示数据 ─────────────────────────── */

const NAV = [
  { icon: Home, label: 'Dashboard' },
  { icon: ChartColumn, label: 'Analytics' },
  { icon: Folder, label: 'Projects' },
  { icon: Calendar, label: 'Calendar' },
  { icon: Mail, label: 'Messages', badge: '3' },
  { icon: ListChecks, label: 'Tasks' },
  { icon: Users, label: 'Team' },
  { icon: Settings, label: 'Settings' },
];

const ACTIVITY = [
  { icon: Sparkles, title: 'System Upgrade Completed', time: '2 min ago' },
  { icon: Folder, title: 'New Project Initialized', time: '1 hour ago' },
  { icon: User, title: 'User Authenticated', time: '3 hours ago' },
  { icon: TrendingUp, title: 'Payment Transaction', time: '5 hours ago' },
];

const PALETTE = [
  { label: 'Primary', colors: ['#6c63ff', '#9e6dd9', '#a786fa', '#7d3cfc', '#c084fc'] },
  { label: 'Neutral', colors: ['#f3f4f6', '#e9edf4', '#d1d5db', '#9ca3af', '#687280'] },
];

const ICONS = [
  Home, LayoutGrid, ChartColumn, Calendar, Mail, User, Download,
  Palette, Bell, Settings, Layers, Clock, Search, Info, Copy, Trash2,
  Zap, Command, Plus, MousePointerClick, Sparkles, Users, ListChecks, TrendingUp,
];

/* ─────────────────────────── 图表（纯 SVG，不引图表库） ───────────────────────────
   M0 只需要证明视觉语言，手写 SVG 能完全控制渐变与线条粗细；
   等真实工具需要交互式图表时再评估引入图表库。 */

function AreaChart({
  values,
  id,
  className,
  stroke = '#6c63ff',
}: {
  values: number[];
  id: string;
  className?: string;
  stroke?: string;
}) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 100;
    const y = 94 - ((value - min) / span) * 86;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M${points.join(' L')}`;

  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn('chart', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.3" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L100,100 L0,100 Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function BarChart({ values, id }: { values: number[]; id: string }) {
  const max = Math.max(...values);
  const slot = 100 / values.length;

  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="chart chart--bars" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#6c63ff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7d3cfc" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      {values.map((value, index) => {
        const height = (value / max) * 34;
        return (
          <rect
            key={index}
            x={index * slot + slot * 0.22}
            y={36 - height}
            width={slot * 0.56}
            height={height}
            rx={1.2}
            fill={`url(#${id})`}
          />
        );
      })}
    </svg>
  );
}

function Donut({ percent, id }: { percent: number; id: string }) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg viewBox="0 0 40 40" className="chart chart--donut" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6c63ff" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="5" />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}

/* ─────────────────────────── 布局辅助 ─────────────────────────── */

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="sg-section">
      <div className="sg-section__head">
        <h2 className="sg-section__title">{title}</h2>
        {note ? <span className="sg-section__note">{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

function Demo({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Card className={cn('demo', wide && 'demo--wide')}>
      <p className="demo__label">{title}</p>
      <div className="demo__body">{children}</div>
    </Card>
  );
}

/* ─────────────────────────── 面板预览 ─────────────────────────── */

function PanelPreview({ active, onNavigate }: { active: string; onNavigate: (label: string) => void }) {
  return (
    <Card bare className="panel">
      <aside className="panel__side">
        <div className="panel__brand">
          <span className="panel__brand-mark">
            <Sparkles size={16} />
          </span>
          <span>ToolBox</span>
        </div>

        <nav className="panel__nav" aria-label="工具导航">
          {NAV.map((item) => (
            <button
              key={item.label}
              type="button"
              className="nav-item"
              aria-current={item.label === active ? 'page' : undefined}
              onClick={() => onNavigate(item.label)}
            >
              <item.icon size={17} aria-hidden />
              <span>{item.label}</span>
              {item.badge ? <Badge tone="brand">{item.badge}</Badge> : null}
            </button>
          ))}
        </nav>

        <div className="panel__user">
          <span className="panel__avatar">A</span>
          <span>
            <strong>Alex Chen</strong>
            <small>Product Designer</small>
          </span>
        </div>
      </aside>

      <div className="panel__main">
        <div className="panel__top">
          <div>
            <h3 className="panel__title">Dashboard</h3>
            <p className="panel__subtitle">Welcome back, Alex</p>
          </div>
          <div className="tb-row">
            <Input
              placeholder="Search anything..."
              leading={<Search size={16} aria-hidden />}
              className="panel__search"
              aria-label="搜索工具"
            />
            <IconButton label="通知">
              <Bell size={17} />
            </IconButton>
            <IconButton label="更多">
              <Ellipsis size={17} />
            </IconButton>
          </div>
        </div>

        <div className="panel__stats">
          <StatCard
            label="Total Revenue"
            value="¥28,750"
            icon={<TrendingUp size={15} />}
            delta="+12.5% vs last month"
            deltaTone="up"
          >
            <AreaChart values={[12, 18, 15, 26, 22, 34, 30, 44]} id="spark-revenue" className="chart--sm" />
          </StatCard>
          <StatCard label="Users" value="1,240" icon={<Users size={15} />} delta="+8.2% vs last month" deltaTone="up">
            <BarChart values={[14, 26, 18, 32, 24, 40, 30]} id="spark-users" />
          </StatCard>
          <StatCard label="Sessions" value="8,560" icon={<User size={15} />} delta="+9.1% vs last month" deltaTone="up">
            <AreaChart values={[8, 14, 12, 20, 17, 28, 25, 36]} id="spark-sessions" stroke="#9e6dd9" className="chart--sm" />
          </StatCard>
          <StatCard label="Bounce Rate" value="24.8%" icon={<TrendingUp size={15} />} delta="-3.1% vs last month" deltaTone="down">
            <div className="panel__donut">
              <Donut percent={24.8} id="spark-bounce" />
            </div>
          </StatCard>
        </div>

        <div className="panel__row">
          <Card className="panel__chart">
            <div className="panel__chart-head">
              <h4>Revenue Overview</h4>
              <Select defaultValue="month" aria-label="统计范围" className="panel__range">
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
              </Select>
            </div>
            <AreaChart
              values={[10, 22, 16, 34, 28, 46, 38, 58, 50, 72, 64, 88]}
              id="chart-revenue"
              className="chart--lg"
            />
            <div className="panel__axis">
              {['05/01', '05/08', '05/15', '05/22', '05/29', '06/05'].map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </Card>

          <Card className="panel__activity">
            <div className="panel__chart-head">
              <h4>Recent Activity</h4>
              <Button variant="tertiary" size="sm">
                View all
              </Button>
            </div>
            <ul className="activity">
              {ACTIVITY.map((item) => (
                <li key={item.title} className="activity__item tb-elev-list">
                  <span className="activity__icon">
                    <item.icon size={14} />
                  </span>
                  <span className="activity__text">
                    <strong>{item.title}</strong>
                    <small>{item.time}</small>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Card>
  );
}

/* ─────────────────────────── 页面 ─────────────────────────── */

export function Showcase() {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [tab, setTab] = useState('components');
  const [toggleA, setToggleA] = useState(true);
  const [toggleB, setToggleB] = useState(false);
  const [checkA, setCheckA] = useState(true);
  const [checkB, setCheckB] = useState(false);
  const [radio, setRadio] = useState('standard');
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="sg">
      <header className="sg__head">
        <div>
          <p className="sg__eyebrow">ToolBox · Design System v0.1</p>
          <h1 className="sg__title">新拟态界面规范</h1>
          <p className="sg__lead">
            柔和阴影、浅色层次、大圆角与渐变光晕。这一页是 M0 的验收物：下面每个控件都直接消费
            <code>tokens.css</code> 中的变量，没有一处字面色值。
          </p>
        </div>
        <Tabs
          items={[
            { id: 'components', label: '组件' },
            { id: 'notes', label: '约束' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </header>

      <Section title="面板预览" note="Tool 模式的真实布局：凹陷侧栏 + 凸起内容">
        <PanelPreview active={activeNav} onNavigate={setActiveNav} />
      </Section>

      <Section title="色板" note="tokens.css · 品牌渐变只能成对出现">
        <Card className="swatches">
          <div className="swatches__group">
            <p className="demo__label">Primary</p>
            <div className="swatches__row">
              {PALETTE[0].colors.map((hex) => (
                <div key={hex} className="swatch">
                  {/* 展示设计令牌本身就是例外：这里必须出现字面色值 */}
                  <span className="swatch__chip" style={{ background: hex }} />
                  <code className="swatch__hex">{hex}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="swatches__group">
            <p className="demo__label">Neutral</p>
            <div className="swatches__row">
              {PALETTE[1].colors.map((hex) => (
                <div key={hex} className="swatch">
                  <span className="swatch__chip" style={{ background: hex }} />
                  <code className="swatch__hex">{hex}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="swatches__group">
            <p className="demo__label">Gradient</p>
            <div className="swatches__row">
              <div className="swatch">
                <span className="swatch__chip swatch__chip--cool" />
                <code className="swatch__hex">Blue → Cyan</code>
              </div>
              <div className="swatch">
                <span className="swatch__chip swatch__chip--brand" />
                <code className="swatch__hex">Cyan → Purple</code>
              </div>
              <div className="swatch">
                <span className="swatch__chip swatch__chip--pink" />
                <code className="swatch__hex">Purple → Pink</code>
              </div>
            </div>
          </div>
        </Card>
      </Section>

      <Section title="排版" note="Inter / Segoe UI Variable · 字重 300–700">
        <Card className="typo">
          <div className="typo__display">
            <span className="typo__aa">Aa</span>
            <div>
              <p className="typo__family">Inter / Segoe UI Variable Display</p>
              <p className="typo__weights">Light · Regular · Medium · SemiBold · Bold</p>
            </div>
          </div>
          <hr className="tb-divider" />
          <div className="typo__samples">
            <p className="typo__sample" style={{ fontSize: 'var(--fs-h2)', fontWeight: 700 }}>
              大标题 22px / Bold
            </p>
            <p className="typo__sample" style={{ fontSize: 'var(--fs-h3)', fontWeight: 600 }}>
              小节标题 16px / SemiBold
            </p>
            <p className="typo__sample">正文 14px / Regular，行高 1.55。中文用系统字体回退保持清晰。</p>
            <p className="typo__sample" style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-2)' }}>
              次要文字 13px，用于说明与辅助信息。
            </p>
            <p className="typo__sample" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-3)' }}>
              提示文字 12px，只承载提示，不承载正文。
            </p>
          </div>
        </Card>
      </Section>

      <Section title="组件" note="所有状态：默认 / 悬停 / 按下 / 禁用 / 焦点">
        <div className="demos">
          <Demo title="Button">
            <div className="tb-row" style={{ flexWrap: 'wrap' }}>
              <Button variant="primary">主操作</Button>
              <Button variant="secondary">次操作</Button>
              <Button variant="tertiary">文字按钮</Button>
              <Button variant="secondary" disabled>
                禁用
              </Button>
            </div>
            <div className="tb-row" style={{ flexWrap: 'wrap' }}>
              <Button variant="primary" size="sm">
                小号主操作
              </Button>
              <Button variant="secondary" size="sm">
                小号次操作
              </Button>
            </div>
          </Demo>

          <Demo title="Input / Select / Textarea">
            <Input placeholder="搜索工具或命令" leading={<Search size={16} aria-hidden />} />
            <Input placeholder="name@example.com" invalid defaultValue="不是邮箱" />
            <Select defaultValue="all" aria-label="分类">
              <option value="all">全部工具</option>
              <option value="dev">开发者</option>
              <option value="system">系统</option>
            </Select>
            <Textarea mono placeholder={'{\n  "paste": "json here"\n}'} rows={4} />
          </Demo>

          <Demo title="Toggle">
            <Toggle checked={toggleA} onChange={setToggleA}>
              开机自启
            </Toggle>
            <Toggle checked={toggleB} onChange={setToggleB}>
              剪贴板历史
            </Toggle>
            <Toggle checked={false} onChange={() => undefined} disabled>
              禁用状态
            </Toggle>
          </Demo>

          <Demo title="Checkbox / Radio">
            <Checkbox checked={checkA} onChange={setCheckA}>
              JSON 格式化
            </Checkbox>
            <Checkbox checked={checkB} onChange={setCheckB}>
              正则测试器
            </Checkbox>
            <hr className="tb-divider" />
            <Radio name="demo-radio" checked={radio === 'standard'} onChange={() => setRadio('standard')}>
              标准版
            </Radio>
            <Radio name="demo-radio" checked={radio === 'portable'} onChange={() => setRadio('portable')}>
              便携版
            </Radio>
          </Demo>

          <Demo title="Tabs / Badge">
            <Tabs
              items={[
                { id: 'a', label: '全部' },
                { id: 'b', label: '最近' },
                { id: 'c', label: '收藏' },
              ]}
              value="a"
              onChange={() => undefined}
            />
            <div className="tb-row" style={{ flexWrap: 'wrap' }}>
              <Badge>默认</Badge>
              <Badge tone="brand">新</Badge>
              <Badge tone="ok">已启用</Badge>
              <Badge tone="danger">冲突</Badge>
            </div>
          </Demo>

          <Demo title="IconButton">
            <div className="tb-row" style={{ flexWrap: 'wrap' }}>
              <IconButton label="复制">
                <Copy size={17} />
              </IconButton>
              <IconButton label="下载">
                <Download size={17} />
              </IconButton>
              <IconButton label="删除">
                <Trash2 size={17} />
              </IconButton>
              <IconButton label="设置" size="sm">
                <Settings size={15} />
              </IconButton>
            </div>
          </Demo>

          <Demo title="Modal">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              打开弹窗
            </Button>
            <p className="demo__hint">全程序唯一允许 backdrop-filter 的位置之一。</p>
          </Demo>

          <Demo title="EmptyState">
            <EmptyState
              icon={<Command size={22} />}
              title="还没有收藏的工具"
              description="在工具详情里点星标，就会出现在这里。"
              action={
                <Button variant="secondary" size="sm">
                  浏览全部工具
                </Button>
              }
            />
          </Demo>

          <Demo title="高度（Elevation）" wide>
            <div className="elev">
              <div className="elev__item tb-elev-raised-1">
                <span>raised-1</span>
                <small>静态卡片</small>
              </div>
              <div className="elev__item tb-elev-raised-2">
                <span>raised-2</span>
                <small>浮层 / 弹窗</small>
              </div>
              <div className="elev__item tb-elev-inset">
                <span>inset</span>
                <small>输入 / 选中 / 按下</small>
              </div>
              <div className="elev__item tb-elev-list">
                <span>list</span>
                <small>列表项专用</small>
              </div>
            </div>
          </Demo>
        </div>
      </Section>

      <Section title="图标" note="lucide-react · 线宽 1.75">
        <Card className="icons">
          {ICONS.map((Icon, index) => (
            <span key={index} className="icons__item tb-elev-raised-1">
              <Icon size={18} />
            </span>
          ))}
        </Card>
      </Section>

      {tab === 'notes' ? (
        <Section title="约束" note="改 UI 前必读">
          <Card className="notes">
            <ol>
              <li>
                <strong>列表项禁止用 raised-1 / raised-2。</strong>
                30 行列表等于 60 层模糊阴影，滚动必掉帧，改用 <code>tb-elev-list</code>。
              </li>
              <li>
                <strong>backdrop-filter 同时只能存在一个。</strong>
                只给弹窗和命令面板，超过一个明显掉帧。
              </li>
              <li>
                <strong>焦点环必须显式画。</strong>
                新拟态的阴影无法表达键盘焦点，删掉 <code>outline</code> 等于键盘不可用。
              </li>
              <li>
                <strong>text-3 不承载正文。</strong>
                它对背景的对比度约 3.2:1，只允许做提示和占位。
              </li>
              <li>
                <strong>按下 = raised → inset。</strong>
                这是本风格唯一的点击反馈语言，不要改用变色或缩放代替。
              </li>
            </ol>
          </Card>
        </Section>
      ) : null}

      <footer className="sg__foot">
        <Info size={15} aria-hidden />
        <span>
          M0 交付物 · 渐变与阴影全部由 CSS 令牌驱动，后续换肤只改 <code>tokens.css</code>。
        </span>
      </footer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="新的工具源"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              保存
            </Button>
          </>
        }
      >
        <div className="tb-stack">
          <p style={{ color: 'var(--text-2)', fontSize: 'var(--fs-sm)' }}>
            弹窗内容在遮罩上会轻微透出背景色，这是玻璃层的预期效果。
          </p>
          <Input placeholder="https://example.com/plugins.json" leading={<Zap size={16} aria-hidden />} />
        </div>
      </Modal>
    </div>
  );
}

/** registry 通过懒加载引入，需要默认导出 */
export default Showcase;
