import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Role } from '@/types'

export interface SessionUser {
  id: number
  name: string
  email: string
  role: Role
  district: string
}

const API_BASE = 'http://localhost:4000/api'

export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>({
    id: 1,
    name: 'Sokha Phan',
    email: 'sokha@example.com',
    role: 'client',
    district: 'Phnom Penh',
  })

  const role = computed<Role>(() => user.value?.role ?? 'client')
  const isAuthenticated = computed(() => user.value !== null)

  function setRole(r: Role) {
    if (user.value) {
      user.value = { ...user.value, role: r }
    } else {
      user.value = {
        id: 1,
        name: r === 'admin' ? 'Admin' : r === 'helper' ? 'Chiv Inthera' : 'Sokha Phan',
        email: `${r}@aider.com`,
        role: r,
        district: 'Phnom Penh',
      }
    }
  }

  async function login(email: string, _password: string, demoRole?: Role) {
    try {
      const res = await fetch(`${API_BASE}/users`)
      if (res.ok) {
        const users: Array<{ id: number; name: string; email: string; role: Role }> = await res.json()
        const match = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
        if (match) {
          user.value = {
            id: match.id,
            name: match.name,
            email: match.email,
            role: match.role,
            district: 'Phnom Penh',
          }
          return user.value
        }
      }
    } catch {
      // Backend offline — fall back to local session
    }

    const inferredRole: Role =
      demoRole ?? (email.includes('admin') ? 'admin' : email.includes('helper') ? 'helper' : 'client')
    user.value = {
      id: Date.now(),
      name: email.split('@')[0] || 'User',
      email,
      role: inferredRole,
      district: 'Phnom Penh',
    }
    return user.value
  }

  async function register(payload: {
    name: string
    email: string
    password: string
    role: Role
    district: string
  }) {
    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          password: payload.password,
          role: payload.role,
        }),
      })
      if (res.ok) {
        const created = await res.json()
        user.value = {
          id: created.id,
          name: created.name,
          email: created.email,
          role: created.role,
          district: payload.district,
        }
        return user.value
      }
    } catch {
      // Backend offline — fall back to local session
    }

    user.value = {
      id: Date.now(),
      name: payload.name,
      email: payload.email,
      role: payload.role,
      district: payload.district,
    }
    return user.value
  }

  async function updateProfile(patch: Partial<Pick<SessionUser, 'name' | 'email' | 'district'>>) {
    if (!user.value) return
    const updated = { ...user.value, ...patch }
    try {
      await fetch(`${API_BASE}/users/${user.value.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: updated.name, email: updated.email }),
      })
    } catch {
      // Offline fallback
    }
    user.value = updated
  }

  function logout() {
    user.value = null
  }

  return {
    user,
    role,
    isAuthenticated,
    setRole,
    login,
    register,
    updateProfile,
    logout,
  }
})
