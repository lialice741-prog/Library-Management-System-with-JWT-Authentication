import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'indexView',
      component: () => import('../views/indexView.vue')
    },
    {
      path: '/books',
      name: 'booksView',
      component: () => import('../views/booksView.vue')
    },
    {
      path: '/search',
      name: 'search',
      component: () => import('../views/searchView.vue')
    },
    {
      path: '/book/add',
      name: 'add',
      component: () => import('../views/add.vue')
    },
    {
      path: '/book/edit/:id',
      name: 'edit',
      component: () => import('../views/edit.vue')
    },
    {
      path: '/book/detail/:id',
      name: 'detail',
      component: () => import('../views/detail.vue')
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue')
    },
    {
      path: '/admin/users',
      name: 'UserManagement',
      component: () => import('../views/users.vue'),
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/users/create',
      name: 'createUser',
      component: () => import('../views/createUser.vue'),
      meta: { requiresAuth: true, requiresAdmin: true }
    },
    {
      path: '/admin/users/edit/:id',
      name: 'editUser',
      component: () => import('../views/editUser.vue'),
      meta: { requiresAuth: true, requiresAdmin: true }
    }
  ],
})

export default router