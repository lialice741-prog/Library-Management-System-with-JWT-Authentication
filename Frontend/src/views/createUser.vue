<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUser, logout } from '../utils/auth.js'
import { authFetch } from '../utils/request.js'

const router = useRouter()


const form = ref({
  email: '',
  firstName: '',
  lastName: '',
  password: '',
  confirmPassword: '',
  role: 'user'
})

const errors = ref({})
const loading = ref(false)
const successMessage = ref('')
const currentUser = ref(null)

const validateForm = () => {
  errors.value = {}

  if (!form.value.email) {
    errors.value.email = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
    errors.value.email = 'Invalid email format'
  }

  if (!form.value.password) {
    errors.value.password = 'Password is required'
  } else if (form.value.password.length < 6) {
    errors.value.password = 'Password must be at least 6 characters'
  }

  if (!form.value.confirmPassword) {
    errors.value.confirmPassword = 'Please confirm your password'
  } else if (form.value.password !== form.value.confirmPassword) {
    errors.value.confirmPassword = 'Passwords do not match'
  }

  if (!form.value.role) {
    errors.value.role = 'Role is required'
  }

  return Object.keys(errors.value).length === 0
}

const submitForm = async () => {
  if (!validateForm()) return

  loading.value = true
  errors.value = {}
  successMessage.value = ''

  try {
    const response = await authFetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: form.value.email,
        firstName: form.value.firstName,
        lastName: form.value.lastName,
        password: form.value.password,
        role: form.value.role
      })
    })

    const data = await response.json()

    if (!response.ok) {
      if (response.status === 409) {
        errors.value.email = data.message
      } else {
        throw new Error(data.message || 'Failed to create user')
      }
      return
    }

    alert('User created successfully!')
    router.push('/admin/users')

    form.value = {
      email: '',
      firstName: '',
      lastName: '',
      password: '',
      confirmPassword: '',
      role: 'user'
    }

    setTimeout(() => {
      router.push('/admin/users')
    }, 3000)

  } catch (error) {
    console.error('Error creating user:', error)
    errors.value.general = error.message || 'Failed to create user. Please try again.'
  } finally {
    loading.value = false
  }
}

const handleLogout = () => {
  logout()
  router.push('/')
}

onMounted(() => {
  currentUser.value = getCurrentUser()

  if (!currentUser.value || currentUser.value.role !== 'admin') {
    alert('You do not have permission to access this page.')
    router.push('/books')
  }
})

</script>

<template>
  <div>
    <nav class="navbar navbar-expand-lg bg-body-tertiary">
      <div class="container-fluid">
        <a class="navbar-brand">Online Library</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarSupportedContent">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item"><a class="nav-link" href="/">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="/books">Books</a></li>
            <li class="nav-item"><a class="nav-link" href="/search">Search</a></li>
            <li class="nav-item"><a class="nav-link active" href="/admin/users">Users</a></li>
          </ul>
          <div class="d-flex">
            <template v-if="currentUser">
              <button class="btn btn-primary me-2" @click="handleLogout">
                Logout
              </button>
            </template>
          </div>
        </div>
      </div>
    </nav>

    <nav aria-label="breadcrumb" class="d-flex justify-content-between align-items-center p-3">
      <ol class="breadcrumb">
        <li class="breadcrumb-item">
          <a href="/admin/users" class="text-decoration-none">Users</a>
        </li>
        <li class="breadcrumb-item active" aria-current="page">Add</li>
      </ol>
    </nav>

    <form class="container" @submit.prevent="submitForm">
      <div v-if="successMessage" class="alert alert-success mb-4" role="alert">
        {{ successMessage }}
      </div>

      <div v-if="errors.general" class="alert alert-danger mb-4" role="alert">
        {{ errors.general }}
      </div>

      <div class="row align-items-center mb-3">
        <div class="col-md-2">
          <label for="email" class="form-label mb-0">Email</label>
        </div>
        <div class="col-md-6">
          <input
            type="email"
            class="form-control"
            :class="{ 'is-invalid': errors.email }"
            id="email"
            v-model="form.email"
            placeholder="Enter email address"
          >
          <div class="invalid-feedback" v-if="errors.email">
            {{ errors.email }}
          </div>
        </div>
      </div>

      <div class="row align-items-center mb-3">
        <div class="col-md-2">
          <label for="password" class="form-label mb-0">Password</label>
        </div>
        <div class="col-md-6">
          <input
            type="password"
            class="form-control"
            :class="{ 'is-invalid': errors.password }"
            id="password"
            v-model="form.password"
            placeholder="Enter password"
          >
          <div class="invalid-feedback" v-if="errors.password">
            {{ errors.password }}
          </div>
        </div>
      </div>

      <div class="row align-items-center mb-3">
        <div class="col-md-2">
          <label for="confirmPassword" class="form-label mb-0">Confirm password</label>
        </div>
        <div class="col-md-6">
          <input
            type="password"
            class="form-control"
            :class="{ 'is-invalid': errors.confirmPassword }"
            id="confirmPassword"
            v-model="form.confirmPassword"
            placeholder="Confirm password"
          >
          <div class="invalid-feedback" v-if="errors.confirmPassword">
            {{ errors.confirmPassword }}
          </div>
        </div>
      </div>

      <div class="row align-items-center mb-3">
        <div class="col-md-2">
          <label for="firstName" class="form-label mb-0">First Name</label>
        </div>
        <div class="col-md-6">
          <input
            type="text"
            class="form-control"
            id="firstName"
            v-model="form.firstName"
            placeholder="Enter first name"
          >
        </div>
      </div>

      <div class="row align-items-center mb-3">
        <div class="col-md-2">
          <label for="lastName" class="form-label mb-0">Last Name</label>
        </div>
        <div class="col-md-6">
          <input
            type="text"
            class="form-control"
            id="lastName"
            v-model="form.lastName"
            placeholder="Enter last name"
          >
        </div>
      </div>

      <div class="row align-items-center mb-4">
        <div class="col-md-2">
          <label class="form-label mb-0">Role</label>
        </div>
        <div class="col-md-6">
          <div class="form-check">
            <input
              class="form-check-input"
              type="radio"
              id="roleUser"
              value="user"
              v-model="form.role"
            >
            <label class="form-check-label" for="roleUser">
              User
            </label>
          </div>
          <div class="form-check">
            <input
              class="form-check-input"
              type="radio"
              id="roleAdmin"
              value="admin"
              v-model="form.role"
            >
            <label class="form-check-label" for="roleAdmin">
              Admin
            </label>
          </div>
          <div class="invalid-feedback d-block" v-if="errors.role">
            {{ errors.role }}
          </div>
        </div>
      </div>

      <div class="row">
        <div class="col-md-8">
          <div class="d-flex gap-2">
            <button
              type="submit"
              class="btn btn-primary"
              :disabled="loading"
            >
              <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status"></span>
              {{ loading ? 'Creating...' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>