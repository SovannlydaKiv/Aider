<!-- src/pages/AdminDashboardPage.vue -->
<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useJobsStore } from '@/stores/jobs'
import type { Role } from '@/types'

interface AdminUser {
  id: number
  name: string
  email: string
  role: Role
  banned?: boolean
}

const jobsStore = useJobsStore()
const activeTab = ref<'jobs' | 'users'>('jobs')

const users = ref<AdminUser[]>([
  { id: 1, name: 'Sokha Phan', email: 'sokha@example.com', role: 'client', banned: false },
  { id: 2, name: 'Borey Meng', email: 'borey@example.com', role: 'client', banned: false },
  { id: 3, name: 'Chiv Inthera', email: 'chiv@example.com', role: 'helper', banned: false },
  { id: 4, name: 'Chan Chenda', email: 'chan@example.com', role: 'helper', banned: false },
  { id: 5, name: 'Vanna Sok', email: 'vanna@example.com', role: 'helper', banned: false },
])

onMounted(async () => {
  await jobsStore.fetchAll()
  try {
    const res = await fetch('http://localhost:4000/api/users')
    if (res.ok) {
      const data: AdminUser[] = await res.json()
      users.value = data.map((u) => ({ ...u, banned: false }))
    }
  } catch {
    // Keep seeded fallback list when backend is offline
  }
})

const totalHelpers = computed(() => users.value.filter((u) => u.role === 'helper').length)
const bannedCount = computed(() => users.value.filter((u) => u.banned).length)

function toggleBan(user: AdminUser) {
  user.banned = !user.banned
}

async function deleteUser(id: number) {
  try {
    await fetch(`http://localhost:4000/api/users/${id}`, { method: 'DELETE' })
  } catch {
    // Offline fallback
  }
  users.value = users.value.filter((u) => u.id !== id)
}

async function deleteJob(id: number) {
  try {
    await fetch(`http://localhost:4000/api/jobs/${id}`, { method: 'DELETE' })
  } catch {
    // Offline fallback
  }
  jobsStore.jobs = jobsStore.jobs.filter((j) => Number(j.id) !== Number(id))
}
</script>

<template>
  <main class="admin-page">
    <h1 class="page-title">Admin Dashboard</h1>
    <p class="page-sub">Moderate job postings and manage platform users.</p>

    <!-- Summary stats -->
    <section class="admin-stats">
      <div class="stat-card">
        <span class="stat-card__label">Total users</span>
        <strong class="stat-card__value">{{ users.length }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-card__label">Helpers</span>
        <strong class="stat-card__value">{{ totalHelpers }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-card__label">Job postings</span>
        <strong class="stat-card__value">{{ jobsStore.jobs.length }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-card__label">Banned users</span>
        <strong class="stat-card__value">{{ bannedCount }}</strong>
      </div>
    </section>

    <!-- Tabs -->
    <div class="admin-tabs">
      <button
        class="chip"
        :class="{ 'chip--active': activeTab === 'jobs' }"
        @click="activeTab = 'jobs'"
      >
        Job Postings ({{ jobsStore.jobs.length }})
      </button>
      <button
        class="chip"
        :class="{ 'chip--active': activeTab === 'users' }"
        @click="activeTab = 'users'"
      >
        Users ({{ users.length }})
      </button>
    </div>

    <!-- Jobs moderation table -->
    <section v-if="activeTab === 'jobs'" class="admin-panel">
      <p v-if="jobsStore.jobs.length === 0" class="state-msg">No job postings found.</p>
      <div v-else class="admin-list">
        <article v-for="job in jobsStore.jobs" :key="job.id" class="admin-row">
          <div class="admin-row__info">
            <h3 class="admin-row__title">{{ job.title }}</h3>
            <p class="admin-row__meta">
              {{ job.district }} ·
              <span class="badge" :class="`badge--${job.urgency}`">{{ job.urgency }}</span>
            </p>
          </div>
          <button class="btn btn--outline btn--danger" @click="deleteJob(job.id)">
            Delete post
          </button>
        </article>
      </div>
    </section>

    <!-- Users management table -->
    <section v-else class="admin-panel">
      <div class="admin-list">
        <article v-for="u in users" :key="u.id" class="admin-row">
          <div class="admin-row__info">
            <h3 class="admin-row__title">
              {{ u.name }}
              <span v-if="u.banned" class="badge badge--urgent">Banned</span>
            </h3>
            <p class="admin-row__meta">{{ u.email }} · {{ u.role }}</p>
          </div>
          <div class="admin-row__actions">
            <button class="btn btn--outline" @click="toggleBan(u)">
              {{ u.banned ? 'Unban' : 'Ban' }}
            </button>
            <button class="btn btn--outline btn--danger" @click="deleteUser(u.id)">
              Remove
            </button>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.admin-page {
  flex: 1;
  padding: 2.5rem clamp(1.5rem, 4vw, 4rem);
  max-width: 1000px;
}

.admin-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 1rem;
  margin-bottom: 1.75rem;
}

.stat-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.stat-card__label {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.stat-card__value {
  font-size: 1.75rem;
  color: var(--color-teal);
}

.admin-tabs {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
}

.admin-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.admin-row {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1rem 1.25rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.admin-row__title {
  font-size: 1.05rem;
  color: var(--color-teal);
  margin: 0 0 0.25rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.admin-row__meta {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.admin-row__actions {
  display: flex;
  gap: 0.5rem;
}
</style>
