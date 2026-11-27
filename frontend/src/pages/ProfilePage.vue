<!-- src/pages/ProfilePage.vue -->
<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import type { Availability, Experience } from '@/types'

const router = useRouter()
const session = useSessionStore()

const districts = [
  'Phnom Penh',
  'Sen Sok',
  'Toul Kork',
  'Chamkar Mon',
  'Daun Penh',
  'Meanchey',
  'Russey Keo',
]

const userForm = reactive({
  name: session.user?.name ?? '',
  email: session.user?.email ?? '',
  district: session.user?.district ?? 'Phnom Penh',
})

const helperForm = reactive({
  experienceLevel: 'some' as Experience,
  availability: 'part_time' as Availability,
  degrees: '',
  bio: '',
})

const savedMessage = ref('')
const errorMessage = ref('')

const initials = computed(() => {
  const name = userForm.name.trim() || 'U'
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

async function saveProfile() {
  savedMessage.value = ''
  errorMessage.value = ''
  if (!userForm.name.trim()) {
    errorMessage.value = 'Name cannot be empty.'
    return
  }
  await session.updateProfile({
    name: userForm.name.trim(),
    email: userForm.email.trim(),
    district: userForm.district,
  })
  savedMessage.value = 'Profile updated!'
}

function handleLogout() {
  session.logout()
  router.push('/login')
}
</script>

<template>
  <main class="profile-page">
    <div v-if="!session.user" class="profile-empty">
      <h1 class="page-title">Not signed in</h1>
      <p class="page-sub">Sign in to view and edit your profile.</p>
      <button class="btn btn--primary" @click="router.push('/login')">Go to Sign in</button>
    </div>

    <div v-else class="profile-container">
      <div class="profile-header">
        <div class="avatar avatar--lg">{{ initials }}</div>
        <div>
          <h1 class="page-title">{{ session.user.name }}</h1>
          <span class="badge badge--verified">{{ session.user.role.toUpperCase() }}</span>
        </div>
      </div>

      <form class="profile-card" @submit.prevent="saveProfile">
        <h2 class="profile-card__title">Account details</h2>

        <div class="form-group">
          <label class="form-label" for="prof-name">Full name</label>
          <input id="prof-name" v-model="userForm.name" type="text" class="form-input" />
        </div>

        <div class="form-group">
          <label class="form-label" for="prof-email">Email</label>
          <input id="prof-email" v-model="userForm.email" type="email" class="form-input" />
        </div>

        <div class="form-group">
          <label class="form-label" for="prof-district">District</label>
          <select id="prof-district" v-model="userForm.district" class="form-input form-input--select">
            <option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>

        <!-- Helper-specific details -->
        <template v-if="session.role === 'helper'">
          <hr class="profile-divider" />
          <h2 class="profile-card__title">Helper profile</h2>

          <div class="form-group">
            <label class="form-label" for="prof-exp">Experience level</label>
            <select id="prof-exp" v-model="helperForm.experienceLevel" class="form-input form-input--select">
              <option value="none">No formal experience</option>
              <option value="some">Some experience</option>
              <option value="degree">Degree / Certified</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-avail">Availability</label>
            <select id="prof-avail" v-model="helperForm.availability" class="form-input form-input--select">
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="whenever_needed">Whenever needed</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-degrees">Degrees / Certificates</label>
            <input
              id="prof-degrees"
              v-model="helperForm.degrees"
              type="text"
              class="form-input"
              placeholder="e.g. Nursing diploma"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="prof-bio">Short bio</label>
            <textarea
              id="prof-bio"
              v-model="helperForm.bio"
              class="form-input form-input--textarea"
              placeholder="Tell families about your care experience..."
            />
          </div>
        </template>

        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>
        <p v-if="savedMessage" class="profile-success">{{ savedMessage }}</p>

        <div class="profile-actions">
          <button type="submit" class="btn btn--primary">Save changes</button>
          <button type="button" class="btn btn--outline btn--danger" @click="handleLogout">
            Sign out
          </button>
        </div>
      </form>
    </div>
  </main>
</template>

<style scoped>
.profile-page {
  flex: 1;
  padding: 2.5rem clamp(1.5rem, 4vw, 4rem);
}

.profile-container {
  max-width: 680px;
}

.profile-empty {
  max-width: 480px;
  padding: 2rem 0;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  margin-bottom: 1.75rem;
}

.profile-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.profile-card__title {
  font-size: 1.2rem;
  color: var(--color-teal);
  margin: 0;
}

.profile-divider {
  border: none;
  border-top: 1px solid var(--color-border);
  margin: 0.5rem 0;
}

.profile-success {
  margin: 0;
  padding: 0.65rem 1rem;
  border-radius: 8px;
  background: var(--color-success-bg);
  color: var(--color-success-text);
  font-weight: 600;
}

.profile-actions {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
}
</style>
