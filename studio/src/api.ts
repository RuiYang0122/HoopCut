export const formats = ['mp4', 'mov', 'mkv', 'avi', 'webm', 'wmv', 'flv'] as const
export const maxFileSize = 2 * 1024 ** 3

export type Settings = { beforeSeconds: number; afterSeconds: number; annotate: boolean }
export type Segment = { source_start: number; source_end: number; reel_start: number; shot_frame: number; shot_time: number }
export type Output = {
  totalShots: number
  madeShots: number
  accuracy: number
  highlightVideo: string | null
  fileSize?: number
  segments?: Segment[]
}
export type Job = {
  status: 'starting' | 'detecting' | 'generating' | 'completed' | 'failed'
  progress: number
  stage: string
  current?: number | null
  total?: number | null
  completed: boolean
  filename?: string
  settings?: { before: number; after: number; annotate: boolean }
  result?: Output
  error?: string
}

type ApiError = { error?: string; success?: boolean }

export class RequestError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options)
  const data = await response.json().catch(() => null) as (T & ApiError) | null
  if (!response.ok || !data || data.success === false) {
    throw new RequestError(data?.error ?? '无法连接剪辑工作台，请检查本地服务是否已启动。', response.status)
  }
  return data
}

function json<T>(path: string, payload: object): Promise<T> {
  return request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
}

function uploadForm<T>(path: string, payload: FormData, progress: (fraction: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api${path}`)
    xhr.responseType = 'json'
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(event.loaded / event.total)
    }
    xhr.onload = () => {
      const data = xhr.response as (T & ApiError) | null
      if (xhr.status >= 200 && xhr.status < 300 && data?.success) resolve(data)
      else reject(new RequestError(data?.error ?? '上传失败，请检查本地剪辑服务。', xhr.status))
    }
    xhr.onerror = () => reject(new Error('无法连接剪辑工作台，请检查本地服务是否已启动。'))
    xhr.send(payload)
  })
}

export async function startJob(file: File, settings: Settings, onUpload: (percent: number) => void): Promise<string> {
  const chunkSize = 8 * 1024 ** 2
  let fileId: string
  if (file.size <= chunkSize) {
    const body = new FormData()
    body.append('video', file)
    const upload = await uploadForm<{ fileId: string }>('/upload', body, (value) => onUpload(Math.round(value * 100)))
    fileId = upload.fileId
  } else {
    const { fileId: id } = await json<{ fileId: string }>('/upload/init', { filename: file.name })
    fileId = id
    const totalChunks = Math.ceil(file.size / chunkSize)
    for (let index = 0; index < totalChunks; index++) {
      const body = new FormData()
      const start = index * chunkSize
      const chunk = file.slice(start, start + chunkSize)
      body.append('chunk', chunk)
      body.append('fileId', fileId)
      body.append('chunkIndex', String(index))
      await uploadForm('/upload/chunk', body, (value) => onUpload(Math.round((start + chunk.size * value) / file.size * 100)))
    }
    await json('/upload/complete', { fileId, filename: file.name, totalChunks })
  }
  onUpload(100)
  const { taskId } = await json<{ taskId: string }>('/process', { fileId, ...settings })
  return taskId
}

export const getJob = (id: string, signal: AbortSignal) => request<Job>(`/progress/${encodeURIComponent(id)}`, { signal })
export const mediaUrl = (filename: string, download = false) => `/api/${download ? 'download' : 'stream'}/${encodeURIComponent(filename)}`
