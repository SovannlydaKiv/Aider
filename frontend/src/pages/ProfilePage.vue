<!-- src/pages/ProfilePage.vue -->
<script setup lang="ts">
import { reactive, ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import { apiRequest, ApiError } from '@/services/api'
import type { Availability, Experience, JobApplication, JobPosting, ReviewItem } from '@/types'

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
  'Por Senchey',
  'Chroy Changvar',
]

const experienceLabel: Record<Experience, string> = {
  none: 'Beginner',
  some: 'Some experience',
  degree: 'Degree / Certified',
}

const availLabel: Record<Availability, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  whenever_needed: 'Whenever needed',
}

const isEditing = ref(false)
const loadingActivity = ref(false)
const savedMessage = ref('')
const errorMessage = ref('')
const appliedJobIds = ref<number[]>([])
const helperApplications = ref<JobApplication[]>([])
const jobs = ref<JobPosting[]>([])
const reviews = ref<ReviewItem[]>([])

const hiredApplications = computed(() =>
  helperApplications.value.filter((a) => a.status === 'accepted'),
)

const userForm = reactive({
  name: '',
  email: '',
  district: 'Phnom Penh',
  bio: '',
})

const helperForm = reactive({
  experienceLevel: 'some' as Experience,
  availability: 'part_time' as Availability,
  degrees: '',
})

function syncFormsFromSession() {
  const u = session.user
  if (!u) return
  userForm.name = u.name
  userForm.email = u.email
  userForm.district = u.district || 'Phnom Penh'
  userForm.bio =
    u.bio ??
    (u.role === 'helper'
      ? 'Patient, dependable caretaker ready to help families with daily routines, meals, and companionship.'
      : u.role === 'client'
        ? 'Looking for warm, trustworthy help for my family in Phnom Penh.'
        : 'Platform administrator keeping Aider safe and helpful for everyone.')

  helperForm.experienceLevel = u.experienceLevel ?? 'some'
  helperForm.availability = u.availability ?? 'part_time'
  helperForm.degrees = (u.degrees ?? []).join(', ')
}

async function loadProfileActivity() {
  if (!session.user) return
  loadingActivity.value = true
  errorMessage.value = ''

  try {
    if (session.role === 'helper') {
      const [allJobs, myApps, myReviews] = await Promise.all([
        apiRequest<JobPosting[]>('/jobs'),
        apiRequest<JobApplication[]>('/applications'),
        apiRequest<ReviewItem[]>(`/reviews?helperId=${session.user.id}`),
      ])
      jobs.value = allJobs.filter((j) => j.status === 'open').slice(0, 4)
      helperApplications.value = myApps
      appliedJobIds.value = myApps.map((a) => Number(a.jobId))
      reviews.value = myReviews
    } else if (session.role === 'client') {
      const [myJobs, myReviews] = await Promise.all([
        apiRequest<JobPosting[]>('/jobs?mine=true'),
        apiRequest<ReviewItem[]>(`/reviews?clientId=${session.user.id}`),
      ])
      jobs.value = myJobs.slice(0, 4)
      reviews.value = myReviews
    }
  } catch (e) {
    errorMessage.value = e instanceof ApiError ? e.message : 'Could not load profile activity.'
  } finally {
    loadingActivity.value = false
  }
}

onMounted(() => {
  syncFormsFromSession()
  loadProfileActivity()
})

watch(
  () => session.user?.id,
  () => {
    isEditing.value = false
    savedMessage.value = ''
    syncFormsFromSession()
    loadProfileActivity()
  },
)

const averageRating = computed(() => {
  if (!reviews.value.length) return '—'
  const sum = reviews.value.reduce((acc, r) => acc + r.ratingScore, 0)
  return (sum / reviews.value.length).toFixed(1)
})

const parsedDegrees = computed(() =>
  helperForm.degrees
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean),
)

const initials = computed(() => {
  const name = (session.user?.name || userForm.name).trim() || 'U'
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
})

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function openEdit() {
  savedMessage.value = ''
  errorMessage.value = ''
  syncFormsFromSession()
  isEditing.value = true
}

function cancelEdit() {
  errorMessage.value = ''
  syncFormsFromSession()
  isEditing.value = false
}

async function saveProfile() {
  savedMessage.value = ''
  errorMessage.value = ''
  if (!userForm.name.trim()) {
    errorMessage.value = 'Name cannot be empty.'
    return
  }

  try {
    await session.updateProfile({
      name: userForm.name.trim(),
      email: userForm.email.trim(),
      district: userForm.district,
      bio: userForm.bio.trim(),
      ...(session.role === 'helper'
        ? {
            experienceLevel: helperForm.experienceLevel,
            availability: helperForm.availability,
            degrees: parsedDegrees.value,
          }
        : {}),
    })
    isEditing.value = false
    savedMessage.value = 'Your profile has been updated!'
  } catch (e) {
    errorMessage.value = e instanceof ApiError ? e.message : 'Failed to save profile changes.'
  }
}

async function applyToJob(jobId: number) {
  if (!session.user || appliedJobIds.value.includes(jobId)) return
  errorMessage.value = ''
  try {
    const created = await apiRequest<JobApplication>('/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId: Number(jobId) }),
    })
    helperApplications.value.unshift(created)
    appliedJobIds.value.push(jobId)
  } catch (e) {
    errorMessage.value = e instanceof ApiError ? e.message : 'Could not submit application.'
  }
}

async function handleLogout() {
  await session.logout()
  router.push('/login')
}
</script>

<template>
  <main class="profile-page">
    <!-- Not signed in -->
    <div v-if="!session.user" class="profile-empty">
      <h1 class="page-title">Not signed in</h1>
      <p class="page-sub">Sign in to view and edit your profile.</p>
      <button class="btn btn--primary" @click="router.push('/login')">Go to Sign in</button>
    </div>

    <!-- Centered Edit Profile Mode -->
    <div v-else-if="isEditing" class="profile-edit-wrap">
      <div class="profile-topbar">
        <div>
          <h1 class="page-title">Edit profile</h1>
          <p class="page-sub">Update your details and how others see you on Aider.</p>
        </div>
        <button type="button" class="btn btn--outline" @click="cancelEdit">← Back to profile</button>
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

        <div class="form-group">
          <label class="form-label" for="prof-bio">
            {{ session.role === 'helper' ? 'Short bio' : 'About me / Household needs' }}
          </label>
          <textarea
            id="prof-bio"
            v-model="userForm.bio"
            class="form-input form-input--textarea"
            :placeholder="
              session.role === 'helper'
                ? 'Tell families about your care experience...'
                : 'Share a bit about your family or the kind of help you look for...'
            "
          />
        </div>

        <!-- Helper-specific editable fields -->
        <template v-if="session.role === 'helper'">
          <hr class="profile-divider" />
          <h2 class="profile-card__title">Helper qualifications</h2>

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
            <label class="form-label" for="prof-degrees">Degrees / Certificates (comma-separated)</label>
            <input
              id="prof-degrees"
              v-model="helperForm.degrees"
              type="text"
              class="form-input"
              placeholder="e.g. Nursing diploma, First Aid"
            />
          </div>
        </template>

        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

        <div class="profile-actions">
          <button type="submit" class="btn btn--primary">Save changes</button>
          <button type="button" class="btn btn--outline" @click="cancelEdit">Cancel</button>
        </div>
      </form>
    </div>

    <!-- Centered Profile Overview Mode -->
    <div v-else class="profile-container">
      <div class="profile-topbar">
        <h1 class="page-title">
          {{
            session.role === 'helper'
              ? 'My helper profile'
              : session.role === 'client'
                ? 'My client profile'
                : 'Admin profile'
          }}
        </h1>
        <div class="profile-topbar__actions">
          <button type="button" class="btn btn--primary" @click="openEdit">Edit profile</button>
          <button type="button" class="btn btn--outline btn--danger" @click="handleLogout">
            Sign out
          </button>
        </div>
      </div>

      <p v-if="savedMessage" class="profile-success">{{ savedMessage }}</p>
      <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

      <!-- Hero Profile Card -->
      <section class="hero-card">
        <div class="hero-card__header">
          <div class="avatar avatar--xl">{{ initials }}</div>
          <div class="hero-card__info">
            <div class="hero-card__name-row">
              <h2 class="hero-card__name">{{ session.user.name }}</h2>
              <span class="badge badge--verified">{{ session.user.role.toUpperCase() }}</span>
            </div>

            <!-- Helper rating & qualifications -->
            <template v-if="session.role === 'helper'">
              <div class="hero-card__rating">
                <span class="stars">★★★★★</span>
                <span class="rating-text">
                  {{ reviews.length ? `${averageRating} out of 5` : 'New helper' }} ·
                  {{ reviews.length }} review{{ reviews.length === 1 ? '' : 's' }}
                </span>
              </div>
              <p class="hero-card__degrees">
                <template v-if="parsedDegrees.length">
                  {{ parsedDegrees.join(', ') }}
                  <span class="badge badge--verified">Verified ✓</span>
                </template>
                <template v-else>Caregiver profile active</template>
              </p>
              <p class="hero-card__meta">
                {{ experienceLabel[helperForm.experienceLevel] }} ·
                {{ availLabel[helperForm.availability] }} ·
                {{ userForm.district }} ·
                {{ session.user.email }}
              </p>
            </template>

            <!-- Client / Admin info -->
            <template v-else>
              <p class="hero-card__meta">
                {{ userForm.district }} · {{ session.user.email }}
              </p>
              <div v-if="session.role === 'client'" class="hero-card__rating">
                <span class="stars">★★★★★</span>
                <span class="rating-text">
                  {{ jobs.length }} job postings · {{ reviews.length }} reviews given
                </span>
              </div>
            </template>
          </div>
        </div>

        <p class="hero-card__bio">{{ userForm.bio }}</p>
      </section>

      <!-- Quick Stats Strip -->
      <section v-if="session.role !== 'admin'" class="stats-grid">
        <div class="stat-card">
          <span class="stat-card__label">
            {{ session.role === 'helper' ? 'Hired jobs' : 'Posted jobs' }}
          </span>
          <strong class="stat-card__value">
            {{ session.role === 'helper' ? hiredApplications.length : jobs.length }}
          </strong>
        </div>
        <div class="stat-card">
          <span class="stat-card__label">
            {{ session.role === 'helper' ? 'Average rating' : 'Avg. rating given' }}
          </span>
          <strong class="stat-card__value">★ {{ averageRating }}</strong>
        </div>
        <div class="stat-card">
          <span class="stat-card__label">
            {{ session.role === 'helper' ? 'Past job reviews' : 'Reviews written' }}
          </span>
          <strong class="stat-card__value">{{ reviews.length }}</strong>
        </div>
      </section>

      <!-- Helper: My Hired Jobs & Applications -->
      <section v-if="session.role === 'helper'" class="section-block">
        <div class="section-header">
          <h2 class="section-title">My hired jobs &amp; applications</h2>
          <span class="section-count">
            {{ hiredApplications.length }} hired · {{ helperApplications.length }} total
          </span>
        </div>

        <p v-if="loadingActivity" class="state-msg">Loading applications…</p>
        <p v-else-if="helperApplications.length === 0" class="state-msg">
          You haven't applied to any jobs yet.
        </p>
        <div v-else class="jobs-grid">
          <article
            v-for="app in helperApplications"
            :key="app.id"
            class="job-card"
            :class="{ 'job-card--hired': app.status === 'accepted' }"
          >
            <div class="job-card__top">
              <h3 class="job-card__title">{{ app.job?.title ?? `Job #${app.jobId}` }}</h3>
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
                    ? 'Hired ✓'
                    : app.status === 'declined'
                      ? 'Declined'
                      : 'Pending'
                }}
              </span>
            </div>
            <p v-if="app.job?.description" class="job-card__desc">{{ app.job.description }}</p>
            <div v-if="app.status === 'accepted' && app.job?.client" class="hired-note">
              Client: <strong>{{ app.job.client.name }}</strong> ({{ app.job.client.email }})
            </div>
            <div class="job-card__footer">
              <span class="job-card__meta">
                {{ app.job?.district ?? 'Phnom Penh' }} ·
                Job status: <strong>{{ app.job?.status ?? 'open' }}</strong>
              </span>
            </div>
          </article>
        </div>
      </section>

      <!-- Admin shortcut -->
      <section v-if="session.role === 'admin'" class="section-block">
        <div class="hero-card admin-cta">
          <div>
            <h2 class="section-title">Platform moderation</h2>
            <p class="hero-card__meta">Review job postings and manage user accounts.</p>
          </div>
          <button class="btn btn--primary" @click="router.push('/admin')">
            Open Admin Dashboard
          </button>
        </div>
      </section>

      <!-- Job Postings Section -->
      <section v-if="session.role !== 'admin'" class="section-block">
        <div class="section-header">
          <h2 class="section-title">
            {{ session.role === 'helper' ? 'Open job postings for you' : 'My job postings' }}
          </h2>
          <button
            v-if="session.role === 'client'"
            class="btn btn--outline btn--sm"
            @click="router.push('/jobs/new')"
          >
            + Post a job
          </button>
          <span v-else class="section-count">{{ jobs.length }} available</span>
        </div>

        <p v-if="loadingActivity" class="state-msg">Loading jobs…</p>
        <p v-else-if="jobs.length === 0" class="state-msg">No job postings yet.</p>
        <div v-else class="jobs-grid">
          <article v-for="job in jobs" :key="job.id" class="job-card">
            <div class="job-card__top">
              <h3 class="job-card__title">{{ job.title }}</h3>
              <span class="badge" :class="`badge--${job.urgency}`">{{ job.urgency }}</span>
            </div>
            <p class="job-card__desc">{{ job.description }}</p>
            <div class="job-card__footer">
              <span class="job-card__meta">
                {{ job.district }} · {{ availLabel[job.timeType] ?? job.timeType }} ·
                <strong>{{ job.status }}</strong>
              </span>

              <button
                v-if="session.role === 'helper'"
                type="button"
                class="btn btn--sm"
                :class="appliedJobIds.includes(Number(job.id)) ? 'btn--outline' : 'btn--primary'"
                :disabled="appliedJobIds.includes(Number(job.id))"
                @click="applyToJob(Number(job.id))"
              >
                {{ appliedJobIds.includes(Number(job.id)) ? 'Applied ✓' : 'Apply' }}
              </button>

              <button
                v-else
                type="button"
                class="btn btn--outline btn--sm"
                @click="router.push(`/jobs/${job.id}/applicants`)"
              >
                View applicants
              </button>
            </div>
          </article>
        </div>
      </section>

      <!-- Ratings & Reviews from Past Jobs -->
      <section v-if="session.role !== 'admin'" class="section-block">
        <div class="section-header">
          <h2 class="section-title">
            {{
              session.role === 'helper'
                ? 'Ratings from past jobs'
                : 'Ratings & reviews from past jobs'
            }}
          </h2>
          <button
            v-if="session.role === 'client'"
            class="btn btn--outline btn--sm"
            @click="router.push('/review')"
          >
            Rate a helper
          </button>
          <span v-else class="section-count">{{ reviews.length }} reviews</span>
        </div>

        <p v-if="reviews.length === 0" class="state-msg">No reviews yet.</p>
        <div v-else class="reviews-grid">
          <article v-for="rev in reviews" :key="rev.id" class="review-card">
            <div class="review-card__header">
              <div>
                <span class="review-card__author">
                  {{
                    session.role === 'helper'
                      ? (rev.client?.name ?? 'Family client')
                      : `For ${rev.helper?.name ?? 'Helper'}`
                  }}
                </span>
                <p class="review-card__job">{{ rev.job?.title ?? 'Completed care job' }}</p>
              </div>
              <span class="review-card__score">★ {{ rev.ratingScore.toFixed(1) }}</span>
            </div>
            <p class="review-card__comment">
              {{ rev.comment || 'Great experience working together.' }}
            </p>
            <span class="review-card__date">{{ formatDate(rev.createdAt) }}</span>
          </article>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.profile-page {
  flex: 1;
  width: 100%;
  padding: 2.5rem clamp(1.5rem, 4vw, 3.5rem);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.profile-container {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.profile-edit-wrap {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.profile-empty {
  width: 100%;
  max-width: 460px;
  margin: 3rem auto;
  text-align: center;
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2.5rem;
}

.profile-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.profile-topbar__actions {
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.hero-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03);
}

.hero-card__header {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
}

.avatar--xl {
  width: 72px;
  height: 72px;
  font-size: 1.45rem;
}

.hero-card__info {
  flex: 1;
  min-width: 220px;
}

.hero-card__name-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  margin-bottom: 0.35rem;
}

.hero-card__name {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.hero-card__rating {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.4rem;
}

.stars {
  color: #f39c12;
  font-size: 1rem;
}

.rating-text {
  font-size: 0.92rem;
  color: var(--color-text-muted);
  font-weight: 600;
}

.hero-card__degrees {
  margin: 0 0 0.35rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.95rem;
  color: var(--color-text);
}

.hero-card__meta {
  color: var(--color-text-muted);
  margin: 0;
  font-size: 0.94rem;
}

.hero-card__bio {
  color: var(--color-text);
  line-height: 1.6;
  font-size: 1.02rem;
  margin: 0;
  border-top: 1px solid #f0f0f0;
  padding-top: 1rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
}

.stat-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.1rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.stat-card__label {
  font-size: 0.88rem;
  color: var(--color-text-muted);
}

.stat-card__value {
  font-size: 1.55rem;
  color: var(--color-teal);
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.section-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.section-count {
  font-size: 0.92rem;
  color: var(--color-text-muted);
}

.btn--sm {
  padding: 0.45rem 0.95rem;
  font-size: 0.9rem;
}

.jobs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.job-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.job-card--hired {
  border-color: var(--color-teal);
  background: #f5fbfa;
}

.hired-note {
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: var(--color-teal-light);
  color: var(--color-teal);
  font-size: 0.88rem;
}

.job-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.6rem;
}

.job-card__title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.job-card__desc {
  margin: 0;
  font-size: 0.93rem;
  color: var(--color-text);
  line-height: 1.45;
}

.job-card__footer {
  margin-top: auto;
  padding-top: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.job-card__meta {
  font-size: 0.86rem;
  color: var(--color-text-muted);
}

.reviews-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

.review-card {
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.review-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
}

.review-card__author {
  font-weight: 700;
  color: var(--color-teal);
  display: block;
}

.review-card__job {
  margin: 0.15rem 0 0;
  font-size: 0.84rem;
  color: var(--color-text-muted);
}

.review-card__score {
  font-weight: 700;
  color: #f39c12;
  font-size: 0.95rem;
  white-space: nowrap;
}

.review-card__comment {
  font-size: 0.92rem;
  color: var(--color-text);
  line-height: 1.5;
  margin: 0;
}

.review-card__date {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  margin-top: auto;
}

.admin-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.profile-card {
  background: #fff;
  border: 1.5px solid var(--color-border);
  border-radius: 16px;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03);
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
  padding: 0.75rem 1.1rem;
  border-radius: 10px;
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
