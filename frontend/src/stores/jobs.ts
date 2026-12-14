import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { JobPosting, JobStatus, NewJob, Status } from '@/types'
import { API_BASE, getStoredToken } from '@/services/api'

function authHeaders(withJson = false): Record<string, string> {
  const headers: Record<string, string> = {}
  if (withJson) headers['Content-Type'] = 'application/json'
  const token = getStoredToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export const useJobsStore = defineStore('jobs', () => {
  const jobs = ref<JobPosting[]>([])
  const status = ref<Status>('idle')
  const error = ref<string | null>(null)

  async function fetchAll(options?: { mine?: boolean }) {
    if (status.value === 'loading') return
    status.value = 'loading'
    error.value = null

    try {
      const query = options?.mine ? '?mine=true' : ''
      const res = await fetch(`${API_BASE}/jobs${query}`, {
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error('Failed to fetch jobs')
      jobs.value = (await res.json()) as JobPosting[]
      status.value = 'success'
    } catch (e) {
      error.value = (e as Error).message
      status.value = 'error'
    }
  }

  async function create(newJob: NewJob): Promise<JobPosting> {
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify({
        title: newJob.title,
        description: newJob.description || 'Details provided upon contact.',
        timeType: newJob.timeType,
        urgency: newJob.urgency,
        district: newJob.district,
      }),
    })
    if (!res.ok) throw new Error('Failed to create job')
    const created: JobPosting = await res.json()
    jobs.value.unshift(created)
    return created
  }

  async function updateStatus(id: number, nextStatus: JobStatus): Promise<JobPosting> {
    const res = await fetch(`${API_BASE}/jobs/${id}`, {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify({ status: nextStatus }),
    })
    if (!res.ok) throw new Error('Failed to update job status')
    const updated: JobPosting = await res.json()
    const idx = jobs.value.findIndex((j) => Number(j.id) === Number(id))
    if (idx !== -1) {
      jobs.value[idx] = { ...jobs.value[idx], ...updated }
    }
    return updated
  }

  async function remove(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/jobs/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('Failed to delete job')
    jobs.value = jobs.value.filter((j) => Number(j.id) !== Number(id))
  }

  return { jobs, status, error, fetchAll, create, updateStatus, remove }
})
