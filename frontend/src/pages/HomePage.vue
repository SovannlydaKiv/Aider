<!-- src/pages/HomePage.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'

const router = useRouter()
const session = useSessionStore()
</script>

<template>
  <main class="home-page">
    <div class="home-container">
      <h1 class="home-page__heading">
        {{
          session.user
            ? `Hello, ${session.user.name}! What do you need today?`
            : 'Hello! What do you need today?'
        }}
      </h1>
      <p class="home-page__sub">Find trusted help for yourself or someone you care about.</p>

      <!-- Admin view -->
      <template v-if="session.role === 'admin'">
        <button class="home-btn home-btn--primary" @click="router.push('/admin')">
          Open Admin Dashboard
        </button>
        <p class="home-page__hint">Moderate job postings and manage platform users.</p>

        <div class="home-page__or-wrap"><span class="home-page__or">or</span></div>

        <button class="home-btn home-btn--outline" @click="router.push('/jobs')">
          Browse all job postings
        </button>
      </template>

      <!-- Helper view -->
      <template v-else-if="session.role === 'helper'">
        <button class="home-btn home-btn--primary" @click="router.push('/jobs')">
          Browse open jobs
        </button>
        <p class="home-page__hint">See urgent and nearby family requests you can apply for.</p>

        <div class="home-page__or-wrap"><span class="home-page__or">or</span></div>

        <button class="home-btn home-btn--outline" @click="router.push('/profile')">
          View my helper profile
        </button>
        <p class="home-page__hint">Keep your availability, experience, and bio up to date.</p>
      </template>

      <!-- Client or Guest view -->
      <template v-else>
        <button
          class="home-btn home-btn--primary"
          @click="router.push(session.isAuthenticated ? '/jobs/new' : '/login')"
        >
          {{ session.isAuthenticated ? '+ Post a job' : 'Sign in to post a job' }}
        </button>
        <p class="home-page__hint">Tell us what you need. Helpers can apply to your job.</p>

        <div class="home-page__or-wrap"><span class="home-page__or">or</span></div>

        <button class="home-btn home-btn--outline" @click="router.push('/helpers')">
          Find a helper
        </button>
        <p class="home-page__hint">
          Browse helpers, read reviews and choose someone you feel good about.
        </p>
      </template>

      <!-- Reassurance Note -->
      <div class="home-page__assurance">
        <p class="home-page__assurance-title">You are always in control.</p>
        <p class="home-page__assurance-text">Nothing is confirmed until you approve a helper.</p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.home-page {
  flex: 1;
  width: 100%;
  padding: 3.5rem clamp(2rem, 5vw, 6rem);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.home-container {
  width: 100%;
  max-width: 900px;
  display: flex;
  flex-direction: column;
}

.home-page__heading {
  font-size: 2.2rem;
  font-weight: 700;
  color: var(--color-teal);
  letter-spacing: -0.01em;
  margin: 0 0 0.5rem;
}

.home-page__sub {
  font-size: 1.1rem;
  color: var(--color-text-muted);
  line-height: 1.5;
  margin: 0 0 2.25rem;
}

.home-btn {
  width: 100%;
  min-height: 60px;
  border-radius: 12px;
  font-size: 1.15rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
  box-sizing: border-box;
}

.home-btn--primary {
  background: var(--color-pink);
  color: #fff;
  border: 2px solid var(--color-pink);
}

.home-btn--primary:hover {
  background: var(--color-pink-hover);
  border-color: var(--color-pink-hover);
}

.home-btn--outline {
  background: #fff;
  color: var(--color-teal);
  border: 2px solid var(--color-teal);
}

.home-btn--outline:hover {
  background: var(--color-teal-light);
}

.home-page__hint {
  color: var(--color-text-muted);
  font-size: 0.95rem;
  margin: 0.65rem 0 0;
}

.home-page__or-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 1.75rem 0;
  position: relative;
}

.home-page__or-wrap::before,
.home-page__or-wrap::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--color-border);
}

.home-page__or {
  padding: 0 1rem;
  color: var(--color-text-muted);
  font-size: 0.95rem;
}

.home-page__assurance {
  margin-top: 2.5rem;
  padding: 1.25rem 1.5rem;
  border-radius: 12px;
  background: var(--color-teal-light);
  border-left: 4px solid var(--color-teal);
}

.home-page__assurance-title {
  font-weight: 700;
  color: var(--color-teal);
  margin: 0 0 0.25rem;
}

.home-page__assurance-text {
  color: var(--color-text);
  margin: 0;
  font-size: 0.95rem;
}
</style>
