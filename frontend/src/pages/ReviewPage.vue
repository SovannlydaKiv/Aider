<!-- src/pages/ReviewPage.vue -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHelpersStore } from '@/stores/helpers'
import { apiRequest, ApiError } from '@/services/api'
import type { JobPosting } from '@/types'

const route = useRoute()
const router = useRouter()
const helpersStore = useHelpersStore()

const jobId = computed(() => Number(route.params.id))
const job = ref<JobPosting | null>(null)
const selectedHelperUserId = ref<number | null>(null)

const rating = ref(0)
const comment = ref('')
const pending = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    const [jobData] = await Promise.all([
      apiRequest<JobPosting>(`/jobs/${jobId.value}`),
      helpersStore.helpers.length ? Promise.resolve() : helpersStore.fetchAll(),
    ])
    job.value = jobData

    const acceptedApp = jobData.applications?.find((a) => a.status === 'accepted')
    if (acceptedApp) {
      selectedHelperUserId.value = acceptedApp.helperId
    } else if (helpersStore.helpers.length) {
      selectedHelperUserId.value = helpersStore.helpers[0]!.userId
    }
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not load job details.'
  }
})

const starLabels = ['1 star', '2 stars', '3 stars', '4 stars', '5 stars']

async function onSubmit() {
  if (rating.value === 0) {
    error.value = 'Please choose a star rating.'
    return
  }
  if (!selectedHelperUserId.value) {
    error.value = 'Please select the helper to review.'
    return
  }

  error.value = ''
  pending.value = true
  try {
    await apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        jobId: jobId.value,
        helperId: selectedHelperUserId.value,
        ratingScore: rating.value,
        comment: comment.value.trim(),
      }),
    })
    router.push('/jobs')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="review-page">
    <div class="review-page__topbar">
      <h1 class="page-title">Rate &amp; review</h1>
      <button class="btn btn--outline" @click="router.push('/jobs')">← Back to My jobs</button>
    </div>

    <div v-if="job" class="review-page__helper-card">
      <div class="avatar avatar--lg">★</div>
      <div>
        <p class="review-page__job-title">{{ job.title }}</p>
        <p class="review-page__job-meta">{{ job.district }}</p>
      </div>
    </div>

    <form class="review-page__form" @submit.prevent="onSubmit" novalidate>
      <div v-if="helpersStore.helpers.length" class="form-group">
        <label class="form-label" for="helper-select">Helper</label>
        <select
          id="helper-select"
          v-model="selectedHelperUserId"
          class="form-input form-input--select"
        >
          <option v-for="h in helpersStore.helpers" :key="h.userId" :value="h.userId">
            {{ h.name }} ({{ h.district }})
          </option>
        </select>
      </div>

      <h2 class="review-page__question">How would you rate this helper?</h2>
      <div class="chip-group">
        <button
          v-for="(label, idx) in starLabels"
          :key="label"
          type="button"
          class="chip"
          :class="{ 'chip--active': rating === idx + 1 }"
          @click="rating = idx + 1"
        >
          {{ label }}
        </button>
      </div>

      <div class="form-group">
        <label class="form-label" for="comment">Your review</label>
        <textarea
          id="comment"
          class="form-input form-input--textarea"
          placeholder="Write a review for the helper"
          v-model="comment"
          rows="5"
        />
      </div>

      <p v-if="error" class="form-error">{{ error }}</p>

      <button class="btn btn--primary review-page__submit" type="submit" :disabled="pending">
        {{ pending ? 'Submitting…' : 'Submit review' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.review-page {
  flex: 1;
  width: 100%;
  padding: 2.5rem clamp(1.5rem, 3.5vw, 4rem);
  box-sizing: border-box;
}

.review-page__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.review-page__helper-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  border: 1.5px solid var(--color-border);
  border-radius: 12px;
  padding: 1.25rem;
  margin-bottom: 2rem;
  background: #fff;
  max-width: 850px;
}

.review-page__job-title {
  font-weight: 700;
  color: var(--color-teal);
  margin: 0 0 0.25rem;
  font-size: 1.05rem;
}

.review-page__job-meta {
  color: var(--color-text-muted);
  margin: 0;
  font-size: 0.9rem;
}

.review-page__form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
  max-width: 850px;
}

.review-page__question {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-teal);
  margin: 0;
}

.review-page__submit {
  padding: 1rem;
  font-size: 1.1rem;
}

.chip-group {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
</style>
