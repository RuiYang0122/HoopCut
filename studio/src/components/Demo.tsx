import { ArrowLeft, CirclePlay } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import runVideo from '../../../assets/run-demo.mp4?url'
import resultVideo from '../../../assets/result-demo.mp4?url'
import { useLocale } from '../locale'

export function Demo() {
  const { t } = useLocale()
  const demos = [
    { title: t.onCourt, url: runVideo },
    { title: t.originalRun, url: resultVideo },
  ]
  const [selected, setSelected] = useState(0)
  const demo = demos[selected]

  return <div className="task-page">
    <Link to="/" className="back-link"><ArrowLeft size={17} /> {t.back}</Link>
    <section className="page-intro compact">
      <div className="eyebrow"><CirclePlay size={15} /> {t.demo}</div>
      <h1>{t.demoTitle}</h1>
      <p>{t.demoDetail}</p>
    </section>
    <div className="panel demo-panel">
      <div className="demo-options" aria-label={t.demoPicker}>
        {demos.map((entry, index) => <button key={entry.url} type="button" className="outline-button" aria-pressed={index === selected} onClick={() => setSelected(index)}>{entry.title}</button>)}
      </div>
      <video key={demo.url} src={demo.url} controls playsInline preload="metadata" aria-label={demo.title} />
    </div>
  </div>
}
