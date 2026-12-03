import { ArrowUpRight, CirclePlay, Clapperboard, Github, Orbit, ScanLine, Scissors, Video } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

export function Layout() {
  return (
    <>
      <header className="site-header">
        <div className="site-width header-inner">
          <Link to="/" className="brand" aria-label="HoopCut 首页">
            <span className="brand-mark"><Orbit strokeWidth={2.4} size={23} /></span>
            Hoop<span>Cut</span>
          </Link>
          <nav aria-label="主导航">
            <NavLink to="/" end><Clapperboard size={16} /> 剪辑工作台</NavLink>
            <NavLink to="/demo"><CirclePlay size={16} /> 演示</NavLink>
          </nav>
          <a className="source-link" href="https://github.com/RuiYang0122/HoopCut" target="_blank" rel="noreferrer" aria-label="GitHub 源码">
            <Github size={19} /> <span>GitHub</span><ArrowUpRight size={13} />
          </a>
        </div>
      </header>
      <main className="site-width"><Outlet /></main>
    </>
  )
}

export function Workflow() {
  return (
    <section className="workflow" aria-label="剪辑流程">
      <div><Video size={19} /><span><strong>导入录像</strong><small>比赛或训练实拍</small></span></div>
      <div><ScanLine size={19} /><span><strong>识别进球</strong><small>检测篮球与篮筐，分析轨迹</small></span></div>
      <div><Scissors size={19} /><span><strong>生成集锦</strong><small>截取进球片段，合并为 MP4</small></span></div>
    </section>
  )
}
