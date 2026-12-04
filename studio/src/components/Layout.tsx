import { ArrowUpRight, CirclePlay, Clapperboard, Github, Globe2, Orbit, ScanLine, Scissors, Video } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

import { useLocale } from '../locale'

export function Layout() {
  const { locale, t, toggleLocale } = useLocale()

  return (
    <>
      <header className="site-header">
        <div className="site-width header-inner">
          <Link to="/" className="brand" aria-label={t.home}>
            <span className="brand-mark"><Orbit strokeWidth={2.4} size={23} /></span>
            Hoop<span>Cut</span>
          </Link>
          <nav aria-label={t.navigation}>
            <NavLink to="/" end><Clapperboard size={16} /> {t.workbench}</NavLink>
            <NavLink to="/demo"><CirclePlay size={16} /> {t.demo}</NavLink>
          </nav>
          <div className="header-actions">
            <button type="button" className="language-switch" onClick={toggleLocale} aria-label={t.switchLanguage} title={t.switchLanguage}>
              <Globe2 size={15} />
              <span lang={locale === 'en' ? 'zh-CN' : 'en'}>{locale === 'en' ? '中文' : 'EN'}</span>
            </button>
            <a className="source-link" href="https://github.com/RuiYang0122/HoopCut" target="_blank" rel="noreferrer" aria-label={t.source}>
              <Github size={19} /> <span>GitHub</span><ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </header>
      <main className="site-width"><Outlet /></main>
    </>
  )
}

export function Workflow() {
  const { t } = useLocale()

  return (
    <section className="workflow" aria-label={t.workflow}>
      <div><Video size={19} /><span><strong>{t.importVideo}</strong><small>{t.importDetail}</small></span></div>
      <div><ScanLine size={19} /><span><strong>{t.detect}</strong><small>{t.detectDetail}</small></span></div>
      <div><Scissors size={19} /><span><strong>{t.export}</strong><small>{t.exportDetail}</small></span></div>
    </section>
  )
}
