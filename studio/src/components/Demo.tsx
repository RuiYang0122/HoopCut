import { ArrowLeft, CirclePlay } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import runVideo from '../../../assets/run-demo.mp4?url'
import resultVideo from '../../../assets/result-demo.mp4?url'

const demos = [
  { title: '球场画面', url: runVideo },
  { title: '初版运行记录', url: resultVideo },
]

export function Demo() {
  const [selected, setSelected] = useState(demos[0])
  return <div className="task-page">
    <Link to="/" className="back-link"><ArrowLeft size={17} /> 返回剪辑工作台</Link>
    <section className="page-intro compact">
      <div className="eyebrow"><CirclePlay size={15} /> 项目演示</div>
      <h1>HoopCut 初版演示</h1>
      <p>2025 年 10 月录制的训练样例和运行记录。</p>
    </section>
    <div className="panel demo-panel">
      <div className="demo-options" aria-label="选择演示视频">
        {demos.map((demo) => <button key={demo.title} type="button" className="outline-button" aria-pressed={selected === demo} onClick={() => setSelected(demo)}>{demo.title}</button>)}
      </div>
      <video key={selected.url} src={selected.url} controls playsInline preload="metadata" aria-label={selected.title} />
    </div>
  </div>
}
