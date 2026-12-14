import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Availability, Experience, HelperProfile, Status } from '@/types'
import { API_BASE, getStoredToken } from '@/services/api'

interface RawHelperProfile {
  id: number
  userId: number
  name?: string
  experience?: Experience
  experienceLevel?: Experience
  degrees?: string[]
  availability: Availability
  district: string
  bio: string
  user?: { id: number; name: string; email: string }
}

function normalizeHelper(raw: RawHelperProfile): HelperProfile {
  return {
    id: Number(raw.id),
    userId: Number(raw.userId),
    name: raw.user?.name ?? raw.name ?? 'Helper',
    experience: raw.experienceLevel ?? raw.experience ?? 'none',
    degrees: raw.degrees ?? [],
    availability: raw.availability,
    district: raw.district,
    bio: raw.bio ?? '',
  }
}

export const useHelpersStore = defineStore('helpers', () => {
  const helpers = ref<HelperProfile[]>([])
  const status = ref<Status>('idle')
  const error = ref<string | null>(null)

  const byId = computed(() => (id: number | string) =>
    helpers.value.find((h) => String(h.id) === String(id)) ?? null,
  )

  async function fetchAll() {
    if (status.value === 'loading') return
    status.value = 'loading'
    error.value = null

    try {
      const token = getStoredToken()
      const headers: Record<string, string> = {}
      if (token) headers.Authorization = `Bearer ${token}`

      const res = await fetch(`${API_BASE}/helper-profiles`, { headers })
      if (!res.ok) throw new Error('Failed to fetch helpers')
      const data = (await res.json()) as RawHelperProfile[]
      helpers.value = data.map(normalizeHelper)
      status.value = 'success'
    } catch (e) {
      error.value = (e as Error).message
      status.value = 'error'
    }
  }

  return { helpers, status, error, byId, fetchAll }
})
