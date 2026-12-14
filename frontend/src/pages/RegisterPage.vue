<!-- src/pages/RegisterPage.vue -->
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { ApiError } from '@/services/api'

const router = useRouter()
const session = useSessionStore()

const districts = [
  'Sen Sok',
  'Toul Kork',
  'Chamkar Mon',
  'Daun Penh',
  'Meanchey',
  'Russey Keo',
  'Por Senchey',
  'Chroy Changvar',
]

const form = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'client' as 'client' | 'helper',
  district: 'Chamkar Mon',
})

const errors = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  general: '',
})

const pending = ref(false)

function validate() {
  errors.name = form.name.trim() ? '' : 'Please enter your full name.'
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ? ''
    : 'Please enter a valid email address.'
  errors.password =
    form.password.length >= 6 ? '' : 'Password must be at least 6 characters.'
  errors.confirmPassword =
    form.confirmPassword === form.password ? '' : 'Passwords do not match.'
  return !errors.name && !errors.email && !errors.password && !errors.confirmPassword
}

async function onSubmit() {
  errors.general = ''
  if (!validate()) return
  pending.value = true
  try {
    await session.register({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
      district: form.district,
    })
    router.push('/profile')
  } catch (e) {
    errors.general =
      e instanceof ApiError
        ? e.message
        : 'Registration failed. Make sure the backend server is running.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-card">
      <h1 class="page-title">Create an account</h1>
      <p class="page-sub">Join Aider to find trusted care or offer your help.</p>

      <form class="auth-form" @submit.prevent="onSubmit" novalidate>
        <div class="form-group">
          <label class="form-label" for="reg-name">Full name</label>
          <input
            id="reg-name"
            v-model="form.name"
            type="text"
            class="form-input"
            :class="{ 'form-input--error': errors.name }"
            placeholder="e.g. Sokha Phan"
          />
          <p v-if="errors.name" class="form-error">{{ errors.name }}</p>
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-email">Email</label>
          <input
            id="reg-email"
            v-model="form.email"
            type="email"
            class="form-input"
            :class="{ 'form-input--error': errors.email }"
            placeholder="you@example.com"
          />
          <p v-if="errors.email" class="form-error">{{ errors.email }}</p>
        </div>

        <div class="form-group">
          <label class="form-label">I am joining as a</label>
          <div class="role-chips">
            <button
              type="button"
              class="chip"
              :class="{ 'chip--active': form.role === 'client' }"
              @click="form.role = 'client'"
            >
              Client (Family / Elderly)
            </button>
            <button
              type="button"
              class="chip"
              :class="{ 'chip--active': form.role === 'helper' }"
              @click="form.role = 'helper'"
            >
              Helper (Caretaker)
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-district">District</label>
          <select id="reg-district" v-model="form.district" class="form-input form-input--select">
            <option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-password">Password</label>
          <input
            id="reg-password"
            v-model="form.password"
            type="password"
            class="form-input"
            :class="{ 'form-input--error': errors.password }"
            placeholder="At least 6 characters"
          />
          <p v-if="errors.password" class="form-error">{{ errors.password }}</p>
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-confirm">Confirm password</label>
          <input
            id="reg-confirm"
            v-model="form.confirmPassword"
            type="password"
            class="form-input"
            :class="{ 'form-input--error': errors.confirmPassword }"
            placeholder="Re-enter your password"
          />
          <p v-if="errors.confirmPassword" class="form-error">{{ errors.confirmPassword }}</p>
        </div>

        <p v-if="errors.general" class="form-error">{{ errors.general }}</p>

        <button class="btn btn--primary auth-submit" type="submit" :disabled="pending">
          {{ pending ? 'Creating account...' : 'Create account' }}
        </button>
      </form>

      <p class="auth-footer">
        Already have an account?
        <button type="button" class="link-btn" @click="router.push('/login')">
          Sign in
        </button>
      </p>
    </div>
  </main>
</template>

<style scoped>
.auth-page {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2.5rem 1.5rem;
}

.auth-card {
  width: 100%;
  max-width: 500px;
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2.25rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.role-chips {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.auth-submit {
  width: 100%;
  min-height: 48px;
  margin-top: 0.4rem;
}

.auth-footer {
  margin: 1.25rem 0 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
