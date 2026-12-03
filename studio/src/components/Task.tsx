import { ArrowLeft, ArrowRight, Check, CircleAlert, Clapperboard, Download, Film, Play, Plus, ScanLine, Target, Timer, Trophy } from 'lucide-react'
import { useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { mediaUrl } from '../api'
import type { Job, Output, Segment } from '../api'
import { useJob } from '../useJob'

const phases = [
  { status: 'starting', title: '准备录像', description: '读取视频信息，初始化处理任务。' },
  { status: 'detecting', title: '识别进球', description: '逐帧检测篮球和篮筐，判断球是否穿过篮圈。' },
  { status: 'generating', title: '导出集锦', description: '按进球时间截取片段，合并为 MP4。' },
] as const

const back = <Link to="/" className="back-link"><ArrowLeft size={17} /> 返回剪辑工作台</Link>

function Loading({ error }: { error: string }) {
  return <section className="panel empty-panel" aria-live="polite">
    <span className="subtle-icon"><Timer size={22} /></span>
    <h1>{error ? '等待工作台连接' : '正在读取任务'}</h1>
    {error && <p>{error} 将自动重试。</p>}
  </section>
}

function TaskError({ title, message }: { title: string; message: string }) {
  return <section className="panel empty-panel">
    <span className="subtle-icon"><CircleAlert size={22} /></span>
    <h1>{title}</h1>
    <p>{message}</p>
    <Link to="/" className="secondary-link">新建剪辑 <ArrowRight size={16} /></Link>
  </section>
}

function Settings({ job }: { job: Job }) {
  return (
    <aside className="panel detail-panel">
      <h2>任务信息</h2>
      <div className="task-file"><span className="subtle-icon"><Film size={19} /></span><strong>{job.filename ?? '已上传视频'}</strong></div>
      {job.settings && <dl>
        <div><dt>进球前</dt><dd>{job.settings.before} 秒</dd></div>
        <div><dt>进球后</dt><dd>{job.settings.after} 秒</dd></div>
        <div><dt>轨迹标注</dt><dd>{job.settings.annotate ? '开启' : '关闭'}</dd></div>
      </dl>}
    </aside>
  )
}

function Processing({ job, error }: { job: Job; error: string }) {
  const current = phases.findIndex((phase) => phase.status === job.status)
  return (
    <>
      <section className="page-intro compact">
        <div className="eyebrow"><ScanLine size={15} /> 处理进度</div>
        <h1>正在生成进球集锦</h1>
        <p>可以稍后回到此页面查看结果。</p>
      </section>
      <section className="task-grid">
        <div className="panel phase-panel">
          <div className="phase-heading"><div aria-live="polite"><h2>{job.stage}</h2><p>{error ? '连接暂时中断，正在重试。' : '逐帧推理的耗时取决于视频长度和设备。'}</p></div><strong>{job.progress}<small>%</small></strong></div>
          <progress max={100} value={job.progress} aria-label="任务进度" />
          <ol className="phases">
            {phases.map((phase, index) => (
              <li key={phase.status} className={index === current ? 'current' : ''} aria-current={index === current ? 'step' : undefined}>
                <span className="phase-icon">{index < current ? <Check size={18} /> : index === current ? <ScanLine size={18} /> : <span />}</span>
                <div><strong>{phase.title}</strong><small>{phase.description}</small></div>
                <span className="phase-state">{index < current ? '已完成' : index === current ? '进行中' : '等待中'}</span>
              </li>
            ))}
          </ol>
        </div>
        <Settings job={job} />
      </section>
    </>
  )
}

function clock(seconds: number) {
  const time = Math.floor(seconds)
  const minutes = Math.floor(time / 60)
  return `${String(minutes).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`
}

function Result({ result }: { result: Output }) {
  const video = useRef<HTMLVideoElement>(null)
  const segments = result.segments ?? []
  const filename = result.highlightVideo
  const reelLength = segments.reduce((sum, segment) => sum + segment.source_end - segment.source_start, 0)

  function seek(segment: Segment) {
    if (!video.current) return
    video.current.currentTime = segment.reel_start
    void video.current.play().catch(() => undefined)
  }

  return (
    <>
      <section className="page-intro compact result-intro">
        <div><div className="eyebrow"><Check size={15} /> 检测完成</div>
          <h1>{filename ? '进球集锦已生成' : '未检测到进球'}</h1>
          <p>{filename ? '预览并跳转到各个进球片段，或下载完整集锦。' : '试一段篮球和篮筐都清楚可见的录像。'}</p></div>
        <div className="result-actions">
          <Link to="/" className="outline-button"><Plus size={17} /> 新建剪辑</Link>
          {filename && <a href={mediaUrl(filename, true)} className="primary-button"><Download size={18} /> 下载 MP4</a>}
        </div>
      </section>
      <section className="stats" aria-label="检测统计">
        <div className="panel stat"><Target size={21} /><span>检测到的投篮<strong>{result.totalShots}</strong></span></div>
        <div className="panel stat"><Trophy size={21} /><span>识别为进球<strong>{result.madeShots}</strong></span></div>
        <div className="panel stat"><ScanLine size={21} /><span>检测命中率<strong>{result.totalShots ? `${result.accuracy.toFixed(1)}%` : '—'}</strong></span></div>
      </section>
      {filename ? (
        <section className="task-grid result-grid">
          <div className="panel result-video">
            <video ref={video} src={mediaUrl(filename)} controls playsInline preload="metadata" aria-label="进球集锦" />
            <div className="video-caption"><Clapperboard size={18} /><strong>进球集锦</strong><span>MP4{reelLength > 0 ? ` · ${clock(reelLength)}` : ''}{result.fileSize ? ` · ${(result.fileSize / 1024 ** 2).toFixed(1)} MB` : ''}</span></div>
          </div>
          <aside className="panel detail-panel moments">
            <h2>进球时间点<span>{segments.length}</span></h2>
            {segments.length ? <ol>{segments.map((segment, index) => (
              <li key={segment.shot_frame}><button type="button" onClick={() => seek(segment)}>
                <span className="subtle-icon"><Play size={15} /></span>
                <span><strong>进球片段 {index + 1}</strong><small>原视频 {clock(segment.shot_time)}</small></span>
                <span className="timestamp">{clock(segment.reel_start)}</span>
              </button></li>
            ))}</ol> : <p>此集锦没有可用的片段索引。</p>}
          </aside>
        </section>
      ) : <section className="panel empty-panel"><Clapperboard size={25} /><h2>这段录像没有生成集锦</h2></section>}
    </>
  )
}

function TaskView({ id, resultPage }: { id: string; resultPage: boolean }) {
  const { job, error, missing } = useJob(id)

  if (job?.status === 'completed' && !resultPage) return <Navigate to={`/result/${id}`} replace />
  if (job && !job.completed && resultPage) return <Navigate to={`/progress/${id}`} replace />

  return <div className="task-page">
    {back}
    {missing ? <TaskError title="找不到剪辑任务" message="请确认链接指向当前工作台的数据目录。" />
      : !job ? <Loading error={error} />
        : job.status === 'failed' ? <TaskError title="处理失败" message={job.error ?? '请重新上传视频。'} />
          : job.result ? <Result result={job.result} /> : <Processing job={job} error={error} />}
  </div>
}

export function Task({ resultPage = false }: { resultPage?: boolean }) {
  const { taskId = '' } = useParams()
  return <TaskView key={taskId} id={taskId} resultPage={resultPage} />
}
