<!-- src/pages/ApplicantsPage.vue -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useJobsStore } from '@/stores/jobs'
import { apiRequest, ApiError } from '@/services/api'
import type { JobApplication, JobPosting, Urgency } from '@/types'

const route = useRoute()
const router = useRouter()
const jobsStore = useJobsStore()

const jobId = computed(() => Number(route.params.id))
const job = ref<JobPosting | null>(null)
const applications = ref<JobApplication[]>([])
const loading = ref(true)
const error = ref('')
const feedback = ref('')
const busyId = ref<number | null>(null)

async function loadData() {
  loading.value = true
  error.value = ''
  try {
    const [jobData, appsData] = await Promise.all([
      apiRequest<JobPosting>(`/jobs/${jobId.value}`),
      apiRequest<JobApplication[]>(`/applications?jobId=${jobId.value}`),
    ])
    job.value = jobData
    applications.value = appsData
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Failed to load applicants.'
  } finally {
    loading.value = false
  }
}

onMounted(loadData)

const pendingApplications = computed(() =>
  applications.value.filter((a) => a.status === 'pending'),
)

const acceptedApplication = computed(() =>
  applications.value.find((a) => a.status === 'accepted') ?? null,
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

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

async function onApprove(app: JobApplication) {
  busyId.value = app.id
  error.value = ''
  feedback.value = ''
  try {
    const updated = await apiRequest<JobApplication>(`/applications/${app.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'accepted' }),
    })

    // Immediately remove pending applicants and mark this one accepted + job filled
    applications.value = applications.value.map((item) => {
      if (item.id === app.id) return { ...item, ...updated, status: 'accepted' }
      if (item.status === 'pending') return { ...item, status: 'declined' }
      return item
    })

    if (job.value) {
      job.value = { ...job.value, status: 'filled' }
    }

    // Keep Pinia jobs store in sync
    const idx = jobsStore.jobs.findIndex((j) => Number(j.id) === jobId.value)
    if (idx !== -1) {
      jobsStore.jobs[idx] = { ...jobsStore.jobs[idx]!, status: 'filled' }
    }

    feedback.value = `Approved ${app.helper?.name ?? 'helper'}! This job posting is now marked as filled.`
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not approve applicant.'
  } finally {
    busyId.value = null
  }
}

async function onDecline(app: JobApplication) {
  busyId.value = app.id
  error.value = ''
  feedback.value = ''
  try {
    await apiRequest<JobApplication>(`/applications/${app.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'declined' }),
    })
    // Immediately update status so they disappear from the pending applicants list
    applications.value = applications.value.map((item) =>
      item.id === app.id ? { ...item, status: 'declined' } : item,
    )
    feedback.value = `Declined ${app.helper?.name ?? 'applicant'}.`
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not decline applicant.'
  } finally {
    busyId.value = null
  }
}

async function markCompleted() {
  if (!job.value) return
  error.value = ''
  try {
    const updated = await jobsStore.updateStatus(job.value.id, 'completed')
    job.value = { ...job.value, status: updated.status }
    feedback.value = 'Job marked as completed! You can now leave a review.'
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not update job status.'
  }
}
</script>

<template>
  <main class="applicants-page">
    <div class="applicants-page__topbar">
      <h1 class="page-title">Applicants</h1>
      <button class="btn btn--outline" @click="router.push('/jobs')">← Back to my jobs</button>
    </div>

    <div v-if="loading" class="state-msg">Loading applicants…</div>
    <div v-else-if="error" class="state-msg state-msg--error">{{ error }}</div>

    <template v-else>
      <p v-if="feedback" class="applicants-feedback">{{ feedback }}</p>

      <!-- Job Summary Header Banner -->
      <div v-if="job" class="job-banner">
        <div class="job-banner__info">
          <div class="job-banner__title-row">
            <h2 class="job-banner__title">{{ job.title }}</h2>
            <span
              class="badge"
              :class="job.status === 'open' ? 'badge--verified' : 'badge--normal'"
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
          <p class="job-banner__meta">
            {{ job.district }} · {{ pendingApplications.length }} pending applicant{{
              pendingApplications.length === 1 ? '' : 's'
            }}
          </p>
        </div>
        <span class="badge" :class="urgencyClass[job.urgency]">
          {{ urgencyLabel[job.urgency] }}
        </span>
      </div>

      <!-- Approved Helper Banner -->
      <section v-if="acceptedApplication" class="approved-card">
        <div class="approved-card__main">
          <div class="avatar">
            {{ initials(acceptedApplication.helper?.name ?? 'H') }}
          </div>
          <div>
            <span class="badge badge--verified">Approved helper ✓</span>
            <h3 class="applicant-card__name">{{ acceptedApplication.helper?.name }}</h3>
            <p class="applicant-card__meta">
              {{ acceptedApplication.helper?.helperProfile?.district ?? job?.district }} ·
              {{ acceptedApplication.helper?.email }}
            </p>
          </div>
        </div>
        <div class="applicant-card__actions">
          <button
            v-if="job?.status === 'filled'"
            class="btn btn--outline"
            @click="markCompleted"
          >
            Mark job completed
          </button>
          <button
            class="btn btn--primary"
            @click="router.push(`/jobs/${jobId}/review`)"
          >
            Rate &amp; review helper
          </button>
        </div>
      </section>

      <!-- Pending Applicants List -->
      <template v-if="job?.status === 'open'">
        <p class="applicants-page__instruction">
          Read a profile before you choose. Approving a helper will mark this job posting as filled.
        </p>

        <div v-if="pendingApplications.length === 0" class="state-msg">
          No pending applicants for this job right now.
        </div>

        <div v-else class="applicants-list">
          <article
            v-for="app in pendingApplications"
            :key="app.id"
            class="applicant-card"
          >
            <div class="applicant-card__main">
              <div class="avatar">{{ initials(app.helper?.name ?? 'H') }}</div>
              <div>
                <h3 class="applicant-card__name">{{ app.helper?.name ?? 'Helper' }}</h3>
                <p class="applicant-card__meta">
                  {{ app.helper?.helperProfile?.district ?? 'Phnom Penh' }} ·
                  {{ app.helper?.email }}
                </p>
                <p
                  v-if="app.helper?.helperProfile?.degrees?.length"
                  class="applicant-card__degree"
                >
                  {{ app.helper.helperProfile.degrees.join(', ') }}
                  <span class="badge badge--verified">Verified ✓</span>
                </p>
              </div>
            </div>

            <div class="applicant-card__actions">
              <button
                v-if="app.helper?.helperProfile?.id"
                class="btn btn--outline"
                @click="router.push(`/helpers/${app.helper.helperProfile.id}`)"
              >
                View profile
              </button>
              <button
                class="btn btn--primary"
                :disabled="busyId === app.id"
                @click="onApprove(app)"
              >
                {{ busyId === app.id ? 'Approving…' : 'Approve' }}
              </button>
              <button
                class="btn btn--outline btn--danger"
                :disabled="busyId === app.id"
                @click="onDecline(app)"
              >
                Decline
              </button>
            </div>
          </article>
        </div>
      </template>
    </template>
  </main>
</template>

<style scoped>
.applicants-page {
  flex: 1;
  width: 100%;
  padding: 2.5rem clamp(1.5rem, 3.5vw, 4rem);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.applicants-page__topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.applicants-feedback {
  margin: 0;
  padding: 0.85rem 1.2rem;
  border-radius: 10px;
  background: var(--color-success-bg);
  color: var(--color-success-text);
  font-weight: 600;
}

.job-banner {
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.5rem;
  background: #fff;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.job-banner__title-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  margin-bottom: 0.35rem;
}

.job-banner__title {
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.job-banner__meta {
  color: var(--color-text-muted);
  margin: 0;
  font-size: 0.95rem;
}

.approved-card {
  border: 2px solid var(--color-teal);
  border-radius: 12px;
  padding: 1.35rem 1.5rem;
  background: var(--color-teal-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.approved-card__main {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.applicants-page__instruction {
  color: var(--color-text-muted);
  font-size: 0.95rem;
  margin: 0;
}

.applicants-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.applicant-card {
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem 1.5rem;
  background: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.applicant-card__main {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.applicant-card__name {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0.15rem 0 0.2rem;
}

.applicant-card__meta {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  margin: 0 0 0.2rem;
}

.applicant-card__degree {
  font-size: 0.88rem;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.applicant-card__actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
}
</style>
