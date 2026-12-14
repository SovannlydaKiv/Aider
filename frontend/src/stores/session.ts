import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Availability, Experience, Role } from '@/types'
import { apiRequest, getStoredToken, setStoredToken } from '@/services/api'

export interface SessionUser {
  id: number
  name: string
  email: string
  role: Role
  district: string
  bio?: string
  helperProfileId?: number
  experienceLevel?: Experience
  availability?: Availability
  degrees?: string[]
}

interface BackendUserResponse {
  id: number
  name: string
  email: string
  role: Role
  helperProfile?: {
    id: number
    experienceLevel: Experience
    degrees: string[]
    availability: Availability
    district: string
    bio: string
  } | null
}

interface AuthResponse {
  accessToken: string
  user: BackendUserResponse
}

function mapBackendUser(raw: BackendUserResponse, fallbackDistrict = 'Phnom Penh'): SessionUser {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    role: raw.role,
    district: raw.helperProfile?.district || fallbackDistrict,
    bio: raw.helperProfile?.bio || undefined,
    helperProfileId: raw.helperProfile?.id,
    experienceLevel: raw.helperProfile?.experienceLevel,
    availability: raw.helperProfile?.availability,
    degrees: raw.helperProfile?.degrees ?? [],
  }
}

export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const token = ref<string | null>(getStoredToken())
  const initialized = ref(false)

  const role = computed<Role | null>(() => user.value?.role ?? null)
  const isAuthenticated = computed(() => Boolean(token.value && user.value))

  async function restoreSession() {
    if (initialized.value) return
    initialized.value = true

    const existingToken = getStoredToken()
    if (!existingToken) {
      token.value = null
      user.value = null
      return
    }

    token.value = existingToken
    try {
      const me = await apiRequest<BackendUserResponse>('/auth/me')
      user.value = mapBackendUser(me)
    } catch {
      // Token expired or invalid — clear stored credentials
      setStoredToken(null)
      token.value = null
      user.value = null
    }
  }

  async function login(email: string, password: string) {
    const res = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    })
    setStoredToken(res.accessToken)
    token.value = res.accessToken
    user.value = mapBackendUser(res.user)
    initialized.value = true
    return user.value
  }

  async function register(payload: {
    name: string
    email: string
    password: string
    role: 'client' | 'helper'
    district: string
  }) {
    const res = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        password: payload.password,
        role: payload.role,
        district: payload.district,
      }),
    })
    setStoredToken(res.accessToken)
    token.value = res.accessToken
    user.value = mapBackendUser(res.user, payload.district)
    initialized.value = true
    return user.value
  }

  async function updateProfile(
    patch: Partial<
      Pick<
        SessionUser,
        'name' | 'email' | 'district' | 'bio' | 'experienceLevel' | 'availability' | 'degrees'
      >
    >,
  ) {
    if (!user.value) return

    // 1. Update core User account on the backend
    const updatedUser = await apiRequest<BackendUserResponse>(`/users/${user.value.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.email !== undefined && { email: patch.email }),
      }),
    })

    // 2. If helper, also persist HelperProfile fields to PostgreSQL
    let helperProfile = updatedUser.helperProfile
    if (user.value.role === 'helper') {
      const profilePayload = {
        experienceLevel: patch.experienceLevel ?? user.value.experienceLevel ?? 'none',
        availability: patch.availability ?? user.value.availability ?? 'whenever_needed',
        district: patch.district ?? user.value.district ?? 'Phnom Penh',
        degrees: patch.degrees ?? user.value.degrees ?? [],
        bio: patch.bio ?? user.value.bio ?? '',
      }
      if (user.value.helperProfileId) {
        helperProfile = await apiRequest(`/helper-profiles/${user.value.helperProfileId}`, {
          method: 'PATCH',
          body: JSON.stringify(profilePayload),
        })
      } else {
        helperProfile = await apiRequest('/helper-profiles', {
          method: 'POST',
          body: JSON.stringify(profilePayload),
        })
      }
    }

    user.value = {
      ...mapBackendUser({ ...updatedUser, helperProfile }, patch.district ?? user.value.district),
      bio: patch.bio ?? helperProfile?.bio ?? user.value.bio,
    }
  }

  async function logout() {
    if (token.value) {
      try {
        await apiRequest('/auth/logout', { method: 'POST' })
      } catch {
        // Proceed with local logout even if server is unreachable
      }
    }
    setStoredToken(null)
    token.value = null
    user.value = null
  }

  return {
    user,
    token,
    role,
    isAuthenticated,
    initialized,
    restoreSession,
    login,
    register,
    updateProfile,
    logout,
  }
})
