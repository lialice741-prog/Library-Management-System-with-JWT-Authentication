<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentUser, logout } from '../utils/auth.js'
import { authFetch } from '../utils/request.js'

const router = useRouter()

const search = ref("")
const data = ref([])
const total = ref(0)
const loading = ref(false)
const sortField = ref("email")
const sortOrder = ref("asc")
const page = ref(1)
const perPage = ref(8)

const currentUser = ref(null)

const totalPages = computed(() => {
  return Math.ceil(total.value / perPage.value)
})

const displayedPages = computed(() => {
  const totalPagesValue = totalPages.value

  if (totalPagesValue <= 3) {
    return Array.from({ length: totalPagesValue }, (_, i) => i + 1)
  }

  if (page.value === 1) {
    return [1, 2, 3]
  } else if (page.value === totalPagesValue) {
    return [totalPagesValue - 2, totalPagesValue - 1, totalPagesValue]
  } else {
    return [page.value - 1, page.value, page.value + 1]
  }
})

watch(() => search.value, () => {
  page.value = 1
  loadAsyncData()
})



const loadAsyncData = async function() {
  const params = [
    `page=${page.value}`,
    `limit=${perPage.value}`,
    `sortField=${sortField.value}`,
    `sortOrder=${sortOrder.value}`
  ]

  if (search.value) {
    params.push(`keyword=${encodeURIComponent(search.value)}`)
  }

  loading.value = true
  try {
    const response = await authFetch(`/api/users?${params.join('&')}`)

    if (!response.ok) {
      if (response.status === 401) {
        handleUnauthorized()
        return
      }
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    perPage.value = result.limit || 8
    total.value = result.total || 0
    data.value = result.users || []

  } catch (error) {
    console.error('Error loading users:', error)
    data.value = []
    total.value = 0
    alert('Failed to load users: ' + error.message)
  } finally {
    loading.value = false
  }
}

const changePage = function(pageNum) {
  if (pageNum >= 1 && pageNum <= totalPages.value) {
    page.value = pageNum
    loadAsyncData()
  }
}

const onSort = function(column, order) {
  sortField.value = column?.field || 'email'
  sortOrder.value = order || 'asc'
  loadAsyncData()
}

const createUser = function() {
  router.push('/admin/users/create')
}

const editUser = function(userId) {
  router.push(`/admin/users/edit/${userId}`)
}


const handleUnauthorized = function() {
  alert('Your session has expired. Please login again.')
  logout()
  router.push('/login')
}

const viewLogin = function() {
  router.push('/login')
}

const userLogout = function() {
  logout()
  currentUser.value = null
  router.push('/')
}

onMounted(async () => {
  currentUser.value = getCurrentUser()

  if (!currentUser.value) {
    alert('Please login to access this page.')
    router.push('/login')
    return
  }

  if (currentUser.value.role !== 'admin') {
    alert('You do not have permission to access this page.')
    router.push('/books')
    return
  }

  await loadAsyncData()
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
              <button class="btn btn-primary me-2" @click="userLogout">
                Logout
              </button>
            </template>
            <template v-else>
              <button class="btn btn-primary me-2" @click="viewLogin">
                Login
              </button>
            </template>
          </div>
        </div>
      </div>
    </nav>

    <nav aria-label="breadcrumb" class="d-flex justify-content-between align-items-center p-3">
      <ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="/admin" class="text-decoration-none">Users /</a></li>
      </ol>
      <div>
        <button class="btn btn-primary" @click="createUser">
          Add
        </button>
      </div>
    </nav>

    <!-- search box -->
    <div class="container-fluid mb-3">
      <div class="row">
        <div class="col-md-12">
          <div class="input-group">
            <input
              v-model="search"
              type="text"
              class="form-control"
              placeholder="Search"
            >
          </div>
        </div>
      </div>
    </div>

    <div class="container-fluid">
      <div class="card">
        <div class="card-body p-0">
          <o-table
            :data="data"
            :loading="loading"
            backend-sorting
            :default-sort="[sortField, sortOrder]"
            @sort="onSort">

            <o-table-column
              v-slot="{ row }"
              field="email"
              label="Email"
              sortable>
              {{ row.email }}
            </o-table-column>

            <o-table-column
              v-slot="{ row }"
              field="firstName"
              label="First Name"
              sortable>
              {{ row.firstName }}
            </o-table-column>

            <o-table-column
              v-slot="{ row }"
              field="lastName"
              label="Last Name"
              sortable>
              {{ row.lastName }}
            </o-table-column>

            <o-table-column
              v-slot="{ row }"
              field="role"
              label="Role"
              sortable>
              {{ row.role }}
            </o-table-column>

            <o-table-column v-slot="{ row }" label="Action">
              <button class="btn btn-sm btn-outline-primary me-1" @click="editUser(row._id)">
                Edit
              </button>
            </o-table-column>
          </o-table>
        </div>

        <div class="card-footer" v-if="totalPages > 1">
          <nav aria-label="Users pagination" class="d-flex">
            <ul class="pagination mb-0">
              <li class="page-item" :class="{ disabled: page === 1 }">
                <a class="page-link" href="#" @click.prevent="changePage(page - 1)">Previous</a>
              </li>

              <li
                class="page-item"
                v-for="pageNum in displayedPages"
                :key="pageNum"
                :class="{ active: pageNum === page }"
              >
                <a class="page-link" href="#" @click.prevent="changePage(pageNum)">{{ pageNum }}</a>
              </li>

              <li class="page-item" :class="{ disabled: page === totalPages }">
                <a class="page-link" href="#" @click.prevent="changePage(page + 1)">Next</a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  </div>
</template>