import { ArrowRight, CircleAlert, Film, Play, SlidersHorizontal, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { formats, maxFileSize, startJob } from '../api'
import { Workflow } from './Layout'

export function Workbench() {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [error, setError] = useState('')

  function choose(next?: File) {
    if (!next || busy) return
    const extension = next.name.split('.').pop()?.toLowerCase()
    if (!formats.some((format) => format === extension) || !next.name.includes('.')) {
      setError('请选择 MP4、MOV、MKV、AVI、WEBM、WMV 或 FLV 视频。')
    } else if (next.size === 0 || next.size > maxFileSize) {
      setError('请选择不超过 2 GB 的非空视频。')
    } else {
      setFile(next)
      setError('')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || busy) return
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    setPercent(0)
    try {
      const task = await startJob(file, {
        beforeSeconds: Number(values.get('before')),
        afterSeconds: Number(values.get('after')),
        annotate: values.has('annotate'),
      }, setPercent)
      navigate(`/progress/${task}`)
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : '任务启动失败')
      setBusy(false)
    }
  }

  return (
    <>
      <section className="page-intro">
        <h1>篮球视频<span className="accent">自动剪辑</span></h1>
        <p>导入训练或比赛录像，识别进球时刻，一键生成可下载的高光集锦。</p>
      </section>
      <div className="workbench-grid">
        <section className="panel footage">
          <div className="sample-image">
            <img src="/reel-poster.webp" alt="篮球穿过篮圈，画面标有蓝色飞行轨迹和红色检测框" />
            <span className="image-label"><span /> 轨迹标注</span>
            <Link className="sample-play" to="/demo" aria-label="播放项目演示"><Play size={25} fill="currentColor" /></Link>
          </div>
          <div className="sample-caption">
            <div className="caption-label">
              <span className="subtle-icon"><Film size={19} /></span>
              <div><strong>进球轨迹 · 实拍示例</strong><small>蓝点标记轨迹，红框标记篮球</small></div>
            </div>
            <Link to="/demo" className="secondary-link">观看演示 <ArrowRight size={16} /></Link>
          </div>
        </section>
        <form className="panel upload-panel" onSubmit={(event) => void submit(event)}>
          <div className="panel-heading">
            <h2>新建剪辑</h2>
            <p>选择一段视频，设置进球前后保留的时间。</p>
          </div>
          <div
            className={`dropzone ${dragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files[0]) }}
          >
            <input ref={input} type="file" hidden aria-label="选择视频文件" accept={formats.map((format) => `.${format}`).join(',')} onChange={(event) => {
              choose(event.currentTarget.files?.[0])
              event.currentTarget.value = ''
            }} />
            {file ? (
              <div className="selected-file">
                <span className="upload-icon"><Film size={23} /></span>
                <span className="file-info"><strong title={file.name}>{file.name}</strong><small>{(file.size / 1024 ** 2).toFixed(1)} MB</small></span>
                <button className="icon-button" aria-label="移除视频" type="button" disabled={busy} onClick={() => { setFile(null); setError('') }}><X size={18} /></button>
              </div>
            ) : (
              <button className="choose-file" type="button" disabled={busy} onClick={() => input.current?.click()}>
                <span className="upload-icon"><UploadCloud size={23} /></span>
                <strong>点击选择或拖入视频</strong>
                <small>MP4、MOV、MKV、AVI、WEBM、WMV、FLV · 最大 2 GB</small>
              </button>
            )}
          </div>
          <fieldset disabled={busy}>
            <legend><SlidersHorizontal size={15} /> 剪辑设置</legend>
            <div className="fields">
              <label>进球前<div><input name="before" type="number" defaultValue={3} min={1} max={30} step="0.1" required /><span>秒</span></div></label>
              <label>进球后<div><input name="after" type="number" defaultValue={1} min={1} max={10} step="0.1" required /><span>秒</span></div></label>
            </div>
            <label className="toggle-row"><input type="checkbox" name="annotate" defaultChecked /><span className="switch" /><span>保留篮球检测框和轨迹</span></label>
          </fieldset>
          {error && <div role="alert" className="notice"><CircleAlert size={17} />{error}</div>}
          {busy && <progress className="upload-progress" value={percent} max={100} aria-label="上传进度" />}
          <button type="submit" className="primary-button" disabled={!file || busy}>
            {busy ? (percent < 100 ? `正在上传 · ${percent}%` : '正在创建任务…') : '生成进球集锦'}
            <ArrowRight size={19} />
          </button>
        </form>
      </div>
      <Workflow />
    </>
  )
}
