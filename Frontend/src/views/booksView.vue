<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from "vue-router";

const router = useRouter();

const books = ref([]);
const page = ref(1);
const limit = ref(6);
const total = ref(0);
const loading = ref(false);
const error = ref('');
const currentUser = ref(null);

const totalPages = computed(() => {
  return Math.ceil(total.value / limit.value);
});

const displayedPages = computed(() => {
  const totalPagesValue = totalPages.value;
  if (totalPagesValue <= 3) {
    return Array.from({ length: totalPagesValue }, (_, i) => i + 1);
  }

  if (page.value === 1) {
    return [1, 2, 3];
  } else if (page.value === totalPagesValue) {
    return [totalPagesValue - 2, totalPagesValue - 1, totalPagesValue];
  } else {
    return [page.value - 1, page.value, page.value + 1];
  }
});

const checkAuthStatus = () => {
  const token = localStorage.getItem('token');
  const userData = localStorage.getItem('user');

  if (token && userData) {
    try {
      currentUser.value = JSON.parse(userData);
    } catch (e) {
      console.error('Error parsing user data:', e);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
};


const logout = async function() {
  const token = localStorage.getItem('token');

  if (token) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (err) {
      console.error('Logout API error:', err);
    }
  }

  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser.value = null;
  window.location.reload();
};

onMounted(async () => {
  checkAuthStatus();
  await loadBooks();
});

const loadBooks = async function() {
  loading.value = true;
  error.value = '';

  try {
    const params = new URLSearchParams({
      page: page.value,
      limit: limit.value
    });

    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`/api/books?${params}`, {
      headers: headers
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    books.value = data.books || [];
    total.value = data.total || 0;

  } catch (err) {
    console.error('Error loading books:', err);
    error.value = err.message || 'Failed to load books. Please try again.';
    books.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const goToPage = function(pageNum) {
  if (pageNum >= 1 && pageNum <= totalPages.value) {
    page.value = pageNum;
    loadBooks();
  }
};

const formatTimeAgo = function(updatedAt) {
  if (!updatedAt) return '';

  const updated = new Date(updatedAt);
  const now = new Date();
  const diffInMs = now - updated;
  const mins = Math.floor(diffInMs / 60000);
  const hours = Math.floor(diffInMs / 3600000);
  const days = Math.floor(diffInMs / 86400000);

  if (mins < 60) {
    return `Last updated ${mins} minute${mins === 1 ? '' : 's'} ago`;
  } else if (hours < 24) {
    return `Last updated ${hours} hour${hours === 1 ? '' : 's'} ago`;
  } else {
    return `Last updated ${days} day${days === 1 ? '' : 's'} ago`;
  }
};

const isAdmin = computed(() => {
  return currentUser.value?.role === 'admin';
});

const viewIndex = () => {
  router.push('/');
}

// const viewBooks = () => {
//   router.push('/books');
// }

const viewSearch = () => {
  router.push('/search');
}

const viewLogin = () => {
  router.push('/login');
}
</script>

<template>
  <div>
    <nav class="navbar navbar-expand-lg bg-body-tertiary">
      <div class="container-fluid">
        <a class="navbar-brand">Online library</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse"
          data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false"
          aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navbarSupportedContent">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item">
              <a class="nav-link" href="#" @click.prevent="viewIndex">Home</a>
            </li>
            <li class="nav-item">
              <a class="nav-link active" href="#" @click.prevent>Books</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#" @click.prevent="viewSearch">Search</a>
            </li>
            <li v-if="currentUser && currentUser.role === 'admin'" class="nav-item">
              <router-link class="nav-link" to="/admin/users">Users</router-link>
            </li>
          </ul>
          <div class="d-flex">
            <template v-if="currentUser">
              <button class="btn btn-primary me-2" @click="logout">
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
        <li class="breadcrumb-item">
          <a href="#" class="text-decoration-none">Books</a>
        </li>
        <li class="breadcrumb-item active" aria-current="page"></li>
      </ol>
      <div v-if="isAdmin" class="d-grid gap-2 d-md-flex justify-content-md-end my-3">
        <router-link to="/book/add" class="btn btn-primary">Add</router-link>
      </div>
    </nav>

    <div v-if="error" class="alert alert-danger m-3" role="alert">
      <strong>Error:</strong> {{ error }}
    </div>

    <div class="container-fluid">
      <div v-if="loading" class="text-center p-4">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="mt-2">Loading...</p>
      </div>

      <div v-if="!loading">
        <div class="row row-cols-1 row-cols-md-3 g-4">
          <div class="col" v-for="book in books" :key="book._id">
            <div class="card h-100">
              <router-link :to="`/book/detail/${book._id}`" class="text-decoration-none">
                <img
                  :src="book.coverImage"
                  class="card-img-top"
                  :alt="book.title"
                  style="height: 200px; object-fit: cover;"
                >
              </router-link>
              <div class="card-body d-flex flex-column">
                <h5 class="card-title">{{ book.title  }}</h5>
                <p class="card-text flex-grow-1">{{ book.description }}</p>

                <div class="update-time mt-auto">
                  <small v-if="book.updatedAt" class="text-muted">
                    {{ formatTimeAgo(book.updatedAt) }}
                  </small>
                </div>

                <div v-if="isAdmin" class="d-grid gap-2 d-md-flex justify-content-md-end mt-3">
                  <router-link :to="`/book/edit/${book._id}`" class="btn btn-outline-primary btn-sm me-2">
                    Edit
                  </router-link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="books.length === 0 && !error" class="text-center py-5">
          <p class="text-muted">No books found.</p>
        </div>

        <nav v-if="books.length > 0 && totalPages > 1" aria-label="Page navigation" class="d-flex mt-4">
          <ul class="pagination">
            <li class="page-item" :class="{ disabled: page === 1 }">
              <a class="page-link" href="#" @click.prevent="goToPage(page - 1)">
                Previous
              </a>
            </li>

            <li
              v-for="pageNum in displayedPages"
              :key="pageNum"
              class="page-item"
              :class="{ active: pageNum === page }"
            >
              <a class="page-link" href="#" @click.prevent="goToPage(pageNum)">
                {{ pageNum }}
              </a>
            </li>

            <li class="page-item" :class="{ disabled: page === totalPages }">
              <a class="page-link" href="#" @click.prevent="goToPage(page + 1)">
                Next
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </div>
</template>