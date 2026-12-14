<!-- src/pages/JobFeedPage.vue -->
<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useJobsStore } from '@/stores/jobs'
import { useSessionStore } from '@/stores/session'
import { apiRequest, ApiError } from '@/services/api'
import type { Availability, JobApplication, Urgency } from '@/types'

const router = useRouter()
const store = useJobsStore()
const session = useSessionStore()

const myApplications = ref<JobApplication[]>([])
const helperTab = ref<'open' | 'applications'>('open')
const actionError = ref('')

onMounted(async () => {
  await store.fetchAll({ mine: session.role === 'client' })
  if (session.role === 'helper') {
    try {
      myApplications.value = await apiRequest<JobApplication[]>('/applications')
      // If the helper has accepted/hired jobs, let them see them easily
      if (myApplications.value.some((a) => a.status === 'accepted')) {
        helperTab.value = 'applications'
      }
    } catch {
      myApplications.value = []
    }
  }
})

const appliedJobIds = computed(() => myApplications.value.map((a) => Number(a.jobId)))
const hiredApplications = computed(() =>
  myApplications.value.filter((a) => a.status === 'accepted'),
)

const urgencyLabel: Record<Urgency, string> = {
  low: 'Any time',
  normal: 'This week',
  urgent: 'Today',
}

const urgencyClass: Record<Urgency, string> = {
  low: 'badge--low',
  normal: 'badge--normal',
  urgent: 'badge--urgent',
}

const availLabel: Record<Availability, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  whenever_needed: 'Whenever needed',
}

const visibleJobs = computed(() =>
  session.role === 'helper'
    ? store.jobs.filter((j) => j.status === 'open')
    : store.jobs,
)

const totalOpen = computed(() => visibleJobs.value.filter((j) => j.status === 'open').length)

function formatDate(iso?: string) {
  return iso ? iso.slice(0, 10) : ''
}

function pendingCount(job: { applications?: JobApplication[]; _count?: { applications: number } }) {
  if (job.applications) {
    return job.applications.filter((a) => a.status === 'pending').length
  }
  return job._count?.applications ?? 0
}

async function applyToJob(jobId: number) {
  if (appliedJobIds.value.includes(jobId)) return
  actionError.value = ''
  try {
    const created = await apiRequest<JobApplication>('/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId }),
    })
    myApplications.value.unshift(created)
  } catch (e) {
    actionError.value = e instanceof ApiError ? e.message : 'Could not apply to this job.'
  }
}

async function deleteJob(jobId: number) {
  actionError.value = ''
  try {
    await store.remove(jobId)
  } catch (e) {
    actionError.value = e instanceof ApiError ? e.message : 'Could not delete job.'
  }
}
</script>

<template>
  <main class="job-feed">
    <div class="job-feed__topbar">
      <div>
        <h1 class="page-title">
          {{
            session.role === 'helper'
              ? 'Jobs & applications'
              : session.role === 'admin'
                ? 'All job postings'
                : 'My jobs'
          }}
        </h1>
        <p class="page-sub">
          <template v-if="session.role === 'helper'">
            {{ totalOpen }} open job{{ totalOpen !== 1 ? 's' : '' }} available ·
            {{ hiredApplications.length }} hired ·
            {{ myApplications.length }} total application{{ myApplications.length === 1 ? '' : 's' }}.
          </template>
          <template v-else>
            You have {{ totalOpen }} open job{{ totalOpen !== 1 ? 's' : '' }}. Choose a job to see
            who can help.
          </template>
        </p>
      </div>
      <!-- Only clients (and admins) can post jobs -->
      <button
        v-if="session.role === 'client' || session.role === 'admin'"
        class="btn btn--primary"
        @click="router.push('/jobs/new')"
      >
        + Post a job
      </button>
    </div>

    <!-- Helper view switcher: Open Jobs vs My Applications & Hired Jobs -->
    <div v-if="session.role === 'helper'" class="helper-tabs">
      <button
        type="button"
        class="chip"
        :class="{ 'chip--active': helperTab === 'open' }"
        @click="helperTab = 'open'"
      >
        Open jobs ({{ visibleJobs.length }})
      </button>
      <button
        type="button"
        class="chip"
        :class="{ 'chip--active': helperTab === 'applications' }"
        @click="helperTab = 'applications'"
      >
        My applications &amp; hired jobs ({{ myApplications.length }})
      </button>
    </div>

    <p v-if="actionError" class="state-msg state-msg--error">{{ actionError }}</p>

    <div v-if="store.status === 'loading'" class="loading-state">
      <div class="spinner"></div>
      <p class="loading-text">Loading jobs…</p>
    </div>
    <div v-else-if="store.status === 'error'" class="state-msg state-msg--error">
      {{ store.error }}
    </div>

    <!-- HELPER TAB: My Applications & Hired Jobs -->
    <template v-else-if="session.role === 'helper' && helperTab === 'applications'">
      <div v-if="myApplications.length === 0" class="state-msg">
        You haven't applied to any jobs yet. Switch to <strong>Open jobs</strong> to apply!
      </div>
      <div v-else class="job-feed__list">
        <article
          v-for="app in myApplications"
          :key="app.id"
          class="job-card"
          :class="{ 'job-card--hired': app.status === 'accepted' }"
        >
          <div class="job-card__body">
            <div>
              <div class="job-card__title-row">
                <h2 class="job-card__title">{{ app.job?.title ?? `Job #${app.jobId}` }}</h2>
                <span
                  class="badge"
                  :class="
                    app.status === 'accepted'
                      ? 'badge--verified'
                      : app.status === 'declined'
                        ? 'badge--urgent'
                        : 'badge--normal'
                  "
                >
                  {{
                    app.status === 'accepted'
                      ? 'Hired / Accepted ✓'
                      : app.status === 'declined'
                        ? 'Declined'
                        : 'Pending review'
                  }}
                </span>
              </div>

              <p class="job-card__meta">
                {{ app.job?.district ?? 'Phnom Penh' }}
                <template v-if="app.job?.timeType">
                  · {{ availLabel[app.job.timeType] ?? app.job.timeType }}
                </template>
                · Applied {{ formatDate(app.appliedAt) }}
              </p>

              <p v-if="app.job?.description" class="job-card__desc">
                {{ app.job.description }}
              </p>

              <div v-if="app.status === 'accepted' && app.job?.client" class="hired-contact">
                <strong>You've been hired!</strong>
                Client: {{ app.job.client.name }} ({{ app.job.client.email }}) ·
                Job status: <strong>{{ app.job.status }}</strong>
              </div>
            </div>

            <span
              v-if="app.job?.urgency"
              class="badge"
              :class="urgencyClass[app.job.urgency]"
            >
              {{ urgencyLabel[app.job.urgency] }}
            </span>
          </div>
        </article>
      </div>
    </template>

    <!-- OPEN JOBS (Helper) OR CLIENT/ADMIN JOBS LIST -->
    <template v-else>
      <div v-if="visibleJobs.length === 0" class="state-msg">
        {{
          session.role === 'helper'
            ? 'No open jobs available right now.'
            : "You haven't posted any jobs yet."
        }}
      </div>
      <div v-else class="job-feed__list">
        <article v-for="job in visibleJobs" :key="job.id" class="job-card">
          <div class="job-card__body">
            <div>
              <div class="job-card__title-row">
                <h2 class="job-card__title">{{ job.title }}</h2>
                <span
                  class="badge"
                  :class="job.status === 'open' ? 'badge--verified' : 'badge--low'"
                >
                  {{
                    job.status === 'open'
                      ? 'Open'
                      : job.status === 'filled'
                        ? 'Filled / Done'
                        : 'Completed'
                  }}
                </span>
              </div>
              <p class="job-card__meta">
                {{ job.district }} · Posted {{ formatDate(job.createdAt) }}
              </p>
              <p class="job-card__desc">{{ job.description }}</p>
              <p v-if="session.role !== 'helper'" class="job-card__sub">
                {{ pendingCount(job) }} pending applicant{{ pendingCount(job) === 1 ? '' : 's' }} ·
                {{ job.status === 'open' ? 'Open for applications' : `Status: ${job.status}` }}
              </p>
            </div>
            <span class="badge" :class="urgencyClass[job.urgency]">
              {{ urgencyLabel[job.urgency] }}
            </span>
          </div>

          <div class="job-card__actions">
            <!-- Helper action: Apply -->
            <button
              v-if="session.role === 'helper'"
              class="btn"
              :class="appliedJobIds.includes(Number(job.id)) ? 'btn--outline' : 'btn--primary'"
              :disabled="appliedJobIds.includes(Number(job.id))"
              @click="applyToJob(Number(job.id))"
            >
              {{ appliedJobIds.includes(Number(job.id)) ? 'Applied ✓' : 'Apply for this job' }}
            </button>

            <!-- Client / Admin actions -->
            <template v-else>
              <button
                class="btn btn--outline"
                @click="router.push(`/jobs/${job.id}/applicants`)"
              >
                {{ job.status === 'open' ? 'View applicants' : 'View hired helper' }}
              </button>
              <button
                v-if="job.status !== 'open' && session.role === 'client'"
                class="btn btn--primary"
                @click="router.push(`/jobs/${job.id}/review`)"
              >
                Rate &amp; review
              </button>
              <button
                class="btn btn--outline btn--danger"
                @click="deleteJob(Number(job.id))"
              >
                Delete
              </button>
            </template>
          </div>
        </article>
      </div>
    </template>
  </main>
</template>

<style scoped>
.job-feed {
  flex: 1;
  width: 100%;
  padding: 2.5rem clamp(1.5rem, 3.5vw, 4rem);
  box-sizing: border-box;
}

.job-feed__topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.25rem;
  gap: 1rem;
  flex-wrap: wrap;
}

.helper-tabs {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.job-feed__list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.job-card {
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.job-card--hired {
  border-color: var(--color-teal);
  background: #f5fbfa;
}

.hired-contact {
  margin-top: 0.65rem;
  padding: 0.65rem 0.9rem;
  border-radius: 8px;
  background: var(--color-teal-light);
  color: var(--color-teal);
  font-size: 0.92rem;
}

.job-card__body {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.job-card__title-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-bottom: 0.3rem;
}

.job-card__title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.job-card__meta {
  color: var(--color-text-muted);
  margin: 0 0 0.35rem;
  font-size: 0.9rem;
}

.job-card__desc {
  color: var(--color-text);
  margin: 0 0 0.35rem;
  font-size: 0.95rem;
}

.job-card__sub {
  color: var(--color-text-muted);
  margin: 0;
  font-size: 0.9rem;
}

.job-card__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4.5rem 2rem;
  gap: 1rem;
}

.spinner {
  width: 44px;
  height: 44px;
  border: 4px solid var(--color-pink-light);
  border-top-color: var(--color-pink);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  color: var(--color-teal);
  font-weight: 600;
  font-size: 1.05rem;
  margin: 0;
}
</style>
