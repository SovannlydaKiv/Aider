<!-- src/pages/LoginPage.vue -->
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { ApiError } from '@/services/api'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()

const form = reactive({
  email: '',
  password: '',
})

const errors = reactive({
  email: '',
  password: '',
  general: '',
})

const pending = ref(false)

function validate() {
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ? ''
    : 'Please enter a valid email address.'
  errors.password =
    form.password.length >= 6 ? '' : 'Password must be at least 6 characters.'
  return !errors.email && !errors.password
}

function redirectAfterLogin(role: string) {
  const redirect = route.query.redirect as string | undefined
  if (redirect && redirect.startsWith('/')) {
    router.push(redirect)
    return
  }
  router.push(role === 'admin' ? '/admin' : '/')
}

async function onSubmit() {
  errors.general = ''
  if (!validate()) return
  pending.value = true
  try {
    const loggedIn = await session.login(form.email.trim(), form.password)
    redirectAfterLogin(loggedIn.role)
  } catch (e) {
    errors.general =
      e instanceof ApiError
        ? e.message
        : 'Could not connect to the API server. Make sure the backend is running.'
  } finally {
    pending.value = false
  }
}

async function quickLogin(email: string) {
  form.email = email
  form.password = 'password123'
  await onSubmit()
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-card">
      <h1 class="page-title">Welcome back</h1>
      <p class="page-sub">Sign in to your Aider account.</p>

      <form class="auth-form" @submit.prevent="onSubmit" novalidate>
        <div class="form-group">
          <label class="form-label" for="login-email">Email</label>
          <input
            id="login-email"
            v-model="form.email"
            type="email"
            class="form-input"
            :class="{ 'form-input--error': errors.email }"
            placeholder="you@example.com"
          />
          <p v-if="errors.email" class="form-error">{{ errors.email }}</p>
        </div>

        <div class="form-group">
          <label class="form-label" for="login-password">Password</label>
          <input
            id="login-password"
            v-model="form.password"
            type="password"
            class="form-input"
            :class="{ 'form-input--error': errors.password }"
            placeholder="Enter your password"
          />
          <p v-if="errors.password" class="form-error">{{ errors.password }}</p>
        </div>

        <p v-if="errors.general" class="form-error">{{ errors.general }}</p>

        <button class="btn btn--primary auth-submit" type="submit" :disabled="pending">
          {{ pending ? 'Signing in...' : 'Sign in' }}
        </button>
      </form>

      <div class="auth-demo">
        <p class="auth-demo__label">Seeded demo accounts (password: <code>password123</code>):</p>
        <div class="auth-demo__chips">
          <button type="button" class="chip" :disabled="pending" @click="quickLogin('sokha@example.com')">
            Client (Sokha)
          </button>
          <button type="button" class="chip" :disabled="pending" @click="quickLogin('chiv@example.com')">
            Helper (Chiv)
          </button>
          <button type="button" class="chip" :disabled="pending" @click="quickLogin('admin@aider.com')">
            Admin
          </button>
        </div>
      </div>

      <p class="auth-footer">
        Don't have an account?
        <button type="button" class="link-btn" @click="router.push('/register')">
          Create one here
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
  max-width: 460px;
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2.25rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.auth-submit {
  width: 100%;
  min-height: 48px;
  margin-top: 0.4rem;
}

.auth-demo {
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-border);
}

.auth-demo__label {
  margin: 0 0 0.6rem;
  font-size: 0.9rem;
  color: var(--color-text-muted);
}

.auth-demo__chips {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.auth-footer {
  margin: 1.25rem 0 0;
  font-size: 0.95rem;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
