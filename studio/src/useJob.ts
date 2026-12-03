import { useEffect, useState } from 'react'

import { getJob, RequestError } from './api'
import type { Job } from './api'

export function useJob(taskId: string) {
  const [job, setJob] = useState<Job | null>(null)
  const [error, setError] = useState('')
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let timer: number

    async function update() {
      try {
        const next = await getJob(taskId, controller.signal)
        if (controller.signal.aborted) return
        setJob(next)
        setError('')
        if (!next.completed) timer = window.setTimeout(update, 1000)
      } catch (issue) {
        if (controller.signal.aborted) return
        if (issue instanceof RequestError && issue.status === 404) {
          setMissing(true)
          return
        }
        setError(issue instanceof Error ? issue.message : '读取任务进度失败')
        timer = window.setTimeout(update, 2500)
      }
    }

    void update()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [taskId])

  return { job, error, missing }
}
