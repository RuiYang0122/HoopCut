import { ArrowRight, CircleAlert, Film, Play, SlidersHorizontal, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { formats, maxFileSize, RequestError, startJob } from '../api'
import { useLocale } from '../locale'
import { Workflow } from './Layout'

type UploadIssue = { kind: 'formatError' | 'sizeError' | 'connectionError' | 'processingError'; detail?: string }

export function Workbench() {
  const { locale, t } = useLocale()
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [percent, setPercent] = useState(0)
  const [error, setError] = useState<UploadIssue | null>(null)

  function choose(next?: File) {
    if (!next || busy) return
    const extension = next.name.split('.').pop()?.toLowerCase()
    if (!formats.some((format) => format === extension) || !next.name.includes('.')) {
      setError({ kind: 'formatError' })
    } else if (next.size === 0 || next.size > maxFileSize) {
      setError({ kind: 'sizeError' })
    } else {
      setFile(next)
      setError(null)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || busy) return
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setError(null)
    setPercent(0)
    try {
      const task = await startJob(file, {
        beforeSeconds: Number(values.get('before')),
        afterSeconds: Number(values.get('after')),
        annotate: values.has('annotate'),
      }, setPercent)
      navigate(`/progress/${task}`)
    } catch (issue) {
      const status = issue instanceof RequestError ? issue.status : 0
      const kind = status === 413 ? 'sizeError' : status === 0 || status >= 500 ? 'connectionError' : 'processingError'
      setError({ kind, detail: issue instanceof RequestError ? issue.message : undefined })
      setBusy(false)
    }
  }

  return (
    <>
      <section className="page-intro">
        <h1>{t.heroLead}<span className="accent">{t.heroAccent}</span></h1>
        <p>{t.intro}</p>
      </section>
      <div className="workbench-grid">
        <section className="panel footage">
          <div className="sample-image">
            <img src="/reel-poster.webp" alt={t.sampleAlt} />
            <span className="image-label"><span /> {t.annotation}</span>
            <Link className="sample-play" to="/demo" aria-label={t.playDemo}><Play size={25} fill="currentColor" /></Link>
          </div>
          <div className="sample-caption">
            <div className="caption-label">
              <span className="subtle-icon"><Film size={19} /></span>
              <div><strong>{t.sample}</strong><small>{t.sampleKey}</small></div>
            </div>
            <Link to="/demo" className="secondary-link">{t.watchDemo} <ArrowRight size={16} /></Link>
          </div>
        </section>
        <form className="panel upload-panel" onSubmit={(event) => void submit(event)}>
          <div className="panel-heading">
            <h2>{t.newEdit}</h2>
            <p>{t.newEditDetail}</p>
          </div>
          <div
            className={`dropzone ${dragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files[0]) }}
          >
            <input ref={input} type="file" hidden aria-label={t.selectFile} accept={formats.map((format) => `.${format}`).join(',')} onChange={(event) => {
              choose(event.currentTarget.files?.[0])
              event.currentTarget.value = ''
            }} />
            {file ? (
              <div className="selected-file">
                <span className="upload-icon"><Film size={23} /></span>
                <span className="file-info"><strong title={file.name}>{file.name}</strong><small>{(file.size / 1024 ** 2).toFixed(1)} MB</small></span>
                <button className="icon-button" aria-label={t.removeFile} type="button" disabled={busy} onClick={() => { setFile(null); setError(null) }}><X size={18} /></button>
              </div>
            ) : (
              <button className="choose-file" type="button" disabled={busy} onClick={() => input.current?.click()}>
                <span className="upload-icon"><UploadCloud size={23} /></span>
                <strong>{t.dropFile}</strong>
                <small>{t.formats}</small>
              </button>
            )}
          </div>
          <fieldset disabled={busy}>
            <legend><SlidersHorizontal size={15} /> {t.settings}</legend>
            <div className="fields">
              <label>{t.before}<div><input name="before" type="number" defaultValue={3} min={1} max={30} step="0.1" required /><span>{t.secondUnit}</span></div></label>
              <label>{t.after}<div><input name="after" type="number" defaultValue={1} min={1} max={10} step="0.1" required /><span>{t.secondUnit}</span></div></label>
            </div>
            <label className="toggle-row"><input type="checkbox" name="annotate" defaultChecked /><span className="switch" /><span>{t.annotationToggle}</span></label>
          </fieldset>
          {error && <div role="alert" className="notice"><CircleAlert size={17} />{(locale === 'zh-CN' && error.detail) || t[error.kind]}</div>}
          {busy && <progress className="upload-progress" value={percent} max={100} aria-label={t.uploadProgress} />}
          <button type="submit" className="primary-button" disabled={!file || busy}>
            {busy ? (percent < 100 ? t.uploading(percent) : t.starting) : t.generate}
            <ArrowRight size={19} />
          </button>
        </form>
      </div>
      <Workflow />
    </>
  )
}
