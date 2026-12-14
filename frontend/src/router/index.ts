import { createRouter, createWebHistory } from 'vue-router'
import { useSessionStore } from '@/stores/session'
import type { Role } from '@/types'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/pages/HomePage.vue'),
    },
    {
      path: '/helpers',
      component: () => import('@/pages/HelperListPage.vue'),
    },
    {
      path: '/helpers/:id',
      component: () => import('@/pages/HelperDetailPage.vue'),
    },
    {
      path: '/jobs',
      component: () => import('@/pages/JobFeedPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['client', 'helper', 'admin'] as Role[] },
    },
    {
      path: '/jobs/:id/applicants',
      component: () => import('@/pages/ApplicantsPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['client', 'admin'] as Role[] },
    },
    {
      path: '/jobs/new',
      component: () => import('@/pages/JobFormPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['client', 'admin'] as Role[] },
    },
    {
      path: '/review',
      component: () => import('@/pages/ReviewListPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['client', 'admin'] as Role[] },
    },
    {
      path: '/jobs/:id/review',
      component: () => import('@/pages/ReviewPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['client', 'admin'] as Role[] },
    },
    {
      path: '/login',
      component: () => import('@/pages/LoginPage.vue'),
    },
    {
      path: '/register',
      component: () => import('@/pages/RegisterPage.vue'),
    },
    {
      path: '/profile',
      component: () => import('@/pages/ProfilePage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin',
      component: () => import('@/pages/AdminDashboardPage.vue'),
      meta: { requiresAuth: true, requiresRoles: ['admin'] as Role[] },
    },
  ],
})

// Route guard: restore JWT session, enforce login and role-based access
router.beforeEach(async (to) => {
  const session = useSessionStore()
  if (!session.initialized) {
    await session.restoreSession()
  }

  const requiresAuth = Boolean(to.meta.requiresAuth)
  const requiresRoles = to.meta.requiresRoles as Role[] | undefined

  if (requiresAuth && !session.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (requiresRoles && requiresRoles.length > 0) {
    if (!session.role || !requiresRoles.includes(session.role)) {
      return '/'
    }
  }
})

export default router
