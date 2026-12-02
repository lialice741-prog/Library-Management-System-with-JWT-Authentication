<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getCurrentUser, logout } from '../utils/auth.js'
import { authFetch } from '../utils/request.js'

const router = useRouter()
const route = useRoute()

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
const deleting = ref(false)
const currentUser = ref(null)
const userId = ref('')

const borrowHistory = ref([])
const currentPage = ref(1)
const totalPages = ref(1)
const pageSize = 3


const validateForm = () => {
  errors.value = {}

  if (!form.value.email) {
    errors.value.email = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
    errors.value.email = 'Invalid email format'
  }

  if (form.value.password && form.value.password.length < 6) {
    errors.value.password = 'Password must be at least 6 characters'
  }

  if (form.value.password && !form.value.confirmPassword) {
    errors.value.confirmPassword = 'Please confirm your password'
  } else if (form.value.password && form.value.password !== form.value.confirmPassword) {
    errors.value.confirmPassword = 'Passwords do not match'
  }

  if (!form.value.role) {
    errors.value.role = 'Role is required'
  }

  return Object.keys(errors.value).length === 0
}

const fetchUserData = async () => {
  try {
    const response = await authFetch(`/api/users/${userId.value}`)
    if (!response.ok) {
      throw new Error('Failed to fetch user data')
    }
    const userData = await response.json()

    form.value = {
      email: userData.email,
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      password: '',
      confirmPassword: '',
      role: userData.role
    }
  } catch (error) {
    console.error('Error fetching user data:', error)
    errors.value.general = 'Failed to load user data'
  }
}

const fetchBorrowHistory = async (page = 1) => {
  try {
    const response = await authFetch(`/api/users/${userId.value}/borrow-history?page=${page}&limit=${pageSize}`)
    if (!response.ok) {
      throw new Error('Failed to fetch borrow history')
    }
    const data = await response.json()
    borrowHistory.value = data.history || []
    totalPages.value = data.totalPages || 1
    currentPage.value = page
  } catch (error) {
    console.error('Error fetching borrow history:', error)
    borrowHistory.value = []
  }
}

const submitForm = async () => {
  if (!validateForm()) return

  loading.value = true
  errors.value = {}

  try {
    const updateData = {
      email: form.value.email,
      firstName: form.value.firstName,
      lastName: form.value.lastName,
      role: form.value.role
    }

    if (form.value.password) {
      updateData.password = form.value.password
    }

    const response = await authFetch(`/api/users/${userId.value}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    })

    const data = await response.json()

    if (!response.ok) {
      if (response.status === 409) {
        errors.value.email = data.message
      } else {
        throw new Error(data.message || 'Failed to update user')
      }
      return
    }

    alert('User updated successfully!')
    router.push('/admin/users')

  } catch (error) {
    console.error('Error updating user:', error)
    errors.value.general = error.message || 'Failed to update user. Please try again.'
  } finally {
    loading.value = false
  }
}

const deleteUser = async () => {
  if (!confirm('Are you sure you want to delete this user?')) {
    return
  }

  deleting.value = true

  try {
    const response = await authFetch(`/api/users/${userId.value}`, {
      method: 'DELETE'
    })

    if (!response.ok) {
      throw new Error('Failed to delete user')
    }

    alert('User deleted successfully!')
    router.push('/admin/users')

  } catch (error) {
    console.error('Error deleting user:', error)
    alert('Failed to delete user. Please try again.')
  } finally {
    deleting.value = false
  }
}

const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    fetchBorrowHistory(page)
  }
}

const displayedPages = computed(() => {
  const pages = []
  const startPage = Math.max(1, currentPage.value - 2)
  const endPage = Math.min(totalPages.value, startPage + 4)

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }
  return pages
})

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString()
}

const handleLogout = () => {
  logout()
  router.push('/')
}

onMounted(() => {
  currentUser.value = getCurrentUser()
  userId.value = route.params.id

  if (!currentUser.value || currentUser.value.role !== 'admin') {
    alert('You do not have permission to access this page.')
    router.push('/books')
    return
  }

  fetchUserData()
  fetchBorrowHistory()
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
        <li class="breadcrumb-item active" aria-current="page">Edit</li>
      </ol>
    </nav>

    <div class="container-fluid">
      <div class="row">
        <div class="col-md-6">
          <form @submit.prevent="submitForm">
            <div v-if="errors.general" class="alert alert-danger mb-4" role="alert">
              {{ errors.general }}
            </div>

            <div class="row align-items-center mb-3">
              <div class="col-md-2">
                <label for="email" class="form-label mb-0">Email</label>
              </div>
              <div class="col-md-8">
                <input
                  type="email"
                  class="form-control"
                  :class="{ 'is-invalid': errors.email }"
                  id="email"
                  v-model="form.email"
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
              <div class="col-md-8">
                <input
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': errors.password }"
                  id="password"
                  v-model="form.password"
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
              <div class="col-md-8">
                <input
                  type="password"
                  class="form-control"
                  :class="{ 'is-invalid': errors.confirmPassword }"
                  id="confirmPassword"
                  v-model="form.confirmPassword"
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
              <div class="col-md-8">
                <input
                  type="text"
                  class="form-control"
                  id="firstName"
                  v-model="form.firstName"
                >
              </div>
            </div>

            <div class="row align-items-center mb-3">
              <div class="col-md-2">
                <label for="lastName" class="form-label mb-0">Last Name</label>
              </div>
              <div class="col-md-8">
                <input
                  type="text"
                  class="form-control"
                  id="lastName"
                  v-model="form.lastName"
                >
              </div>
            </div>

            <div class="row align-items-center mb-4">
              <div class="col-md-2">
                <label class="form-label mb-0">Role</label>
              </div>
              <div class="col-md-8">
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
              <div class="col-md-10">
                <div class="d-flex gap-2">
                  <button
                    type="submit"
                    class="btn btn-primary"
                    :disabled="loading"
                  >
                    <span v-if="loading" class="spinner-border spinner-border-sm me-2" role="status"></span>
                    {{ loading ? 'Updating...' : 'Save' }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger ms-auto"
                    @click="deleteUser"
                    :disabled="deleting"
                  >
                    <span v-if="deleting" class="spinner-border spinner-border-sm me-2" role="status"></span>
                    {{ deleting ? 'Deleting...' : 'Delete' }}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        <!-- borrow history -->
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title mb-0">Borrow History</h3>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-striped table-bordered mb-0">
                  <thead class="table-light">
                    <tr>
                      <th>Book Title</th>
                      <th>Borrow Date</th>
                      <th>Return Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="record in borrowHistory" :key="record._id">
                      <td>{{ record.bookTitle || 'Unknown Book' }}</td>
                      <td>{{ formatDate(record.borrowDate) }}</td>
                      <td>{{ record.returnDate ? formatDate(record.returnDate) : 'Not returned' }}</td>
                    </tr>
                    <tr v-if="borrowHistory.length === 0">
                      <td colspan="3" class="text-center py-4">No borrow history found</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="card-footer">
              <nav aria-label="Borrow history pagination">
                <ul class="pagination justify-content-center mb-0">
                  <li class="page-item" :class="{ disabled: currentPage === 1 }">
                    <a class="page-link" href="#" @click.prevent="changePage(currentPage - 1)">Previous</a>
                  </li>

                  <li
                    class="page-item"
                    v-for="page in displayedPages"
                    :key="page"
                    :class="{ active: page === currentPage }"
                  >
                    <a class="page-link" href="#" @click.prevent="changePage(page)">{{ page }}</a>
                  </li>

                  <li class="page-item" :class="{ disabled: currentPage === totalPages }">
                    <a class="page-link" href="#" @click.prevent="changePage(currentPage + 1)">Next</a>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>